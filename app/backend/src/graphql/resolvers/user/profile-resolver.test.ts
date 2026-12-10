import { Author } from "../../../database/entities/author/author";
import { Book } from "../../../database/entities/book/book";
import { BookRecommendation } from "../../../database/entities/book/bookRecommendation";
import { BookReview } from "../../../database/entities/book/bookReview";
import { User } from "../../../database/entities/user/user";
import { UserBook } from "../../../database/entities/user/user-book";
import { Roles } from "../../../types/types";
import {
    makeContext,
    makeUser,
    stubPersistence,
} from "../../../test/factories";
import { ProfileResolver } from "./profile-resolver";

const user = makeUser("user-1");

function makeUserBook(
    id: string,
    favoriteRank: number | null = null,
): UserBook {
    return Object.assign(new UserBook(), {
        id,
        isFavorite: favoriteRank !== null,
        favoriteRank,
    });
}

// Risque : un lecteur place en favori le livre d'un autre, hors des rangs 1 à
// 3, ou deux favoris partagent un rang.
describe("ProfileResolver.setFavoriteBook", () => {
    const resolver = new ProfileResolver();

    beforeEach(() => {
        jest.restoreAllMocks();
        stubPersistence(UserBook);
    });

    it.each([0, 4])("refuse le rang %i (hors de 1 à 3)", async (rank) => {
        const findOne = jest.spyOn(UserBook, "findOne");

        await expect(
            resolver.setFavoriteBook("ub-1", rank, makeContext(user)),
        ).rejects.toMatchObject({ statusCode: 400 });
        expect(findOne).not.toHaveBeenCalled();
    });

    it("ne cherche que dans la bibliothèque de l'utilisateur connecté", async () => {
        const findOne = jest.spyOn(UserBook, "findOne").mockResolvedValue(null);

        await expect(
            resolver.setFavoriteBook("ub-other", 1, makeContext(user)),
        ).rejects.toMatchObject({ statusCode: 404 });
        expect(findOne).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: "ub-other", user: { id: "user-1" } },
            }),
        );
    });

    it("libère le rang occupé par un autre favori", async () => {
        const target = makeUserBook("ub-1");
        const previous = makeUserBook("ub-2", 1);
        jest.spyOn(UserBook, "findOne")
            .mockResolvedValueOnce(target)
            .mockResolvedValueOnce(previous);

        const result = await resolver.setFavoriteBook(
            "ub-1",
            1,
            makeContext(user),
        );

        expect(result).toMatchObject({ isFavorite: true, favoriteRank: 1 });
        expect(previous).toMatchObject({
            isFavorite: false,
            favoriteRank: null,
        });
    });

    it("garde le livre favori s'il occupe déjà ce rang", async () => {
        const target = makeUserBook("ub-1", 2);
        jest.spyOn(UserBook, "findOne")
            .mockResolvedValueOnce(target)
            .mockResolvedValueOnce(target);

        const result = await resolver.setFavoriteBook(
            "ub-1",
            2,
            makeContext(user),
        );

        expect(result).toMatchObject({ isFavorite: true, favoriteRank: 2 });
    });
});

// Risque : le nombre de livres lus d'une bibliothèque non partagée fuit vers
// les autres lecteurs, ou les compteurs dépendent du journal purgé.
describe("ProfileResolver.userProfileStats", () => {
    const resolver = new ProfileResolver();
    const owner = Object.assign(makeUser("owner"), {
        isLibraryPublic: false,
    });

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.spyOn(User, "findOne").mockResolvedValue(owner);
        jest.spyOn(Book, "count").mockResolvedValue(2);
        jest.spyOn(Author, "count").mockResolvedValue(1);
        jest.spyOn(UserBook, "count").mockResolvedValue(7);
        jest.spyOn(BookReview, "count").mockResolvedValue(3);
        jest.spyOn(BookRecommendation, "count").mockResolvedValue(4);
    });

    it("cache les livres lus d'une bibliothèque privée à un autre lecteur", async () => {
        const stats = await resolver.userProfileStats(
            "owner",
            makeContext(makeUser("other")),
        );
        expect(stats.finished).toBeNull();
        expect(stats.reviews).toBe(3);
    });

    it("cache les livres lus d'une bibliothèque privée à un visiteur", async () => {
        const stats = await resolver.userProfileStats(
            "owner",
            makeContext(null),
        );
        expect(stats.finished).toBeNull();
    });

    it("montre les livres lus au propriétaire et à l'admin", async () => {
        const mine = await resolver.userProfileStats(
            "owner",
            makeContext(owner),
        );
        const admin = await resolver.userProfileStats(
            "owner",
            makeContext(makeUser("admin", Roles.Admin)),
        );
        expect(mine).toEqual({
            added: 2,
            finished: 7,
            reviews: 3,
            authors: 1,
            recommendations: 4,
        });
        expect(admin.finished).toBe(7);
    });

    it("renvoie NOT_FOUND pour un compte inexistant", async () => {
        jest.spyOn(User, "findOne").mockResolvedValue(null);
        await expect(
            resolver.userProfileStats("ghost", makeContext(owner)),
        ).rejects.toMatchObject({ statusCode: 404 });
    });
});

// Risque : la bio, l'avatar ou la bannière d'un profil masqué restent visibles
// d'un tiers, ou le motif du masquage lui est révélé.
describe("ProfileResolver : profil masqué", () => {
    const resolver = new ProfileResolver();
    const masked = Object.assign(makeUser("owner"), {
        avatar: "https://img/avatar.webp",
        banner: "https://img/banner.webp",
        bio: "Injure",
        profileModeratedAt: new Date(),
        profileModerationReason: "HARASSMENT" as const,
    });
    const fields = async (viewer: ReturnType<typeof makeUser> | null) => {
        const context = makeContext(viewer);
        return {
            avatar: await resolver.avatar(masked, context),
            banner: await resolver.banner(masked, context),
            bio: await resolver.bio(masked, context),
            reason: await resolver.profileModerationReason(masked, context),
        };
    };

    it("vide la bio, l'avatar et la bannière pour un tiers et un visiteur", async () => {
        const empty = { avatar: null, banner: null, bio: null, reason: null };
        expect(await fields(makeUser("other"))).toEqual(empty);
        expect(await fields(null)).toEqual(empty);
    });

    it("les montre, avec le motif, au titulaire et au modérateur", async () => {
        const full = {
            avatar: masked.avatar,
            banner: masked.banner,
            bio: masked.bio,
            reason: "HARASSMENT",
        };
        expect(await fields(makeUser("owner"))).toEqual(full);
        expect(await fields(makeUser("mod", Roles.Moderator))).toEqual(full);
    });

    it("montre un profil non masqué à tous", async () => {
        const visible = Object.assign(makeUser("x"), { avatar: "a.webp" });
        expect(await resolver.avatar(visible, makeContext(null))).toBe(
            "a.webp",
        );
    });
});
