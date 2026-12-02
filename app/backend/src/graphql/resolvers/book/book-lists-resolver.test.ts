import { BookList } from "../../../database/entities/book/book-list";
import {
    removeBookListSharedAction,
    syncBookListPublication,
} from "../../../services/bookLists/book-list-publication";
import { rateLimiter } from "../../../middlewares/rate-limiter";
import {
    makeContext,
    makeUser,
    stubPersistence,
} from "../../../test/factories";
import { Roles } from "../../../types/types";
import { BookListsResolver } from "./book-lists-resolver";

jest.mock("../../../services/bookLists/book-list-publication");

const syncPublication = syncBookListPublication as jest.Mock;
const removeShared = removeBookListSharedAction as jest.Mock;

const owner = makeUser("owner");
const stranger = makeUser("stranger");
const admin = makeUser("admin", Roles.Admin);

function makeList(over: Partial<BookList> = {}): BookList {
    return Object.assign(new BookList(), {
        id: "list-1",
        name: "Polars nordiques",
        description: null,
        isPrivate: true,
        user: owner,
        ...over,
    });
}

describe("BookListsResolver", () => {
    const resolver = new BookListsResolver();

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
        rateLimiter.reset();
        stubPersistence(BookList);
        jest.spyOn(BookList, "count").mockResolvedValue(0);
        syncPublication.mockResolvedValue(0);
    });

    // Risque : une liste vide de nom, publique par accident, ou au-delà du
    // plafond de 50.
    describe("createBookList", () => {
        it("refuse un visiteur", async () => {
            await expect(
                resolver.createBookList({ name: "A" }, makeContext(null)),
            ).rejects.toThrow();
        });

        it("refuse un nom fait d'espaces", async () => {
            await expect(
                resolver.createBookList({ name: "   " }, makeContext(owner)),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("refuse une 51e liste", async () => {
            jest.spyOn(BookList, "count").mockResolvedValue(50);
            await expect(
                resolver.createBookList(
                    { name: "Une de plus" },
                    makeContext(owner),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("crée une liste privée par défaut, description vide ramenée à null", async () => {
            const list = await resolver.createBookList(
                { name: "  Polars nordiques ", description: "" },
                makeContext(owner),
            );
            expect(list.name).toBe("Polars nordiques");
            expect(list.isPrivate).toBe(true);
            expect(list.description).toBeNull();
            expect(list.user).toBe(owner);
        });
    });

    // Risque : un lecteur modifie la liste d'un autre.
    describe("updateBookList", () => {
        it("renvoie NOT_FOUND pour la liste d'un autre", async () => {
            const findOne = jest
                .spyOn(BookList, "findOne")
                .mockResolvedValue(null);
            await expect(
                resolver.updateBookList(
                    "list-1",
                    { name: "Volée" },
                    makeContext(stranger),
                ),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(findOne).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { id: "list-1", user: { id: "stranger" } },
                }),
            );
        });

        it("synchronise la publication et renvoie l'XP gagnée", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(makeList());
            syncPublication.mockResolvedValue(20);

            const list = await resolver.updateBookList(
                "list-1",
                { isPrivate: false },
                makeContext(owner),
            );

            expect(list.isPrivate).toBe(false);
            expect(syncPublication).toHaveBeenCalledWith("list-1");
            expect(list.xpGained).toBe(20);
        });
    });

    // Risque : un lecteur supprime la liste d'un autre, ou une liste
    // supprimée reste annoncée dans le fil.
    describe("deleteBookList", () => {
        it("renvoie NOT_FOUND pour la liste privée d'un autre", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(makeList());
            await expect(
                resolver.deleteBookList("list-1", makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 404 });
        });

        it("refuse la liste publique d'un autre", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(
                makeList({ isPrivate: false }),
            );
            await expect(
                resolver.deleteBookList("list-1", makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 403 });
            expect(removeShared).not.toHaveBeenCalled();
        });

        it("laisse l'admin supprimer et retire l'annonce du fil", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(
                makeList({ isPrivate: false }),
            );
            await expect(
                resolver.deleteBookList("list-1", makeContext(admin)),
            ).resolves.toBe(true);
            expect(removeShared).toHaveBeenCalledWith("list-1");
        });

        it("laisse le propriétaire supprimer sa liste", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(makeList());
            await expect(
                resolver.deleteBookList("list-1", makeContext(owner)),
            ).resolves.toBe(true);
        });
    });
});
