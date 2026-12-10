import { Book } from "../../../database/entities/book/book";
import { Quote } from "../../../database/entities/book/quote";
import { QuoteLike } from "../../../database/entities/book/quote-like";
import { grantXpService } from "../../../services/grind/grant-xp-service";
import {
    removeQuoteSharedAction,
    syncQuoteSharedAction,
} from "../../../services/quotes/quote-feed-action";
import { rateLimiter } from "../../../middlewares/rate-limiter";
import {
    makeBook,
    makeContext,
    makeUser,
    stubPersistence,
} from "../../../test/factories";
import { Roles, UserActionType } from "../../../types/types";
import { QuoteSort, QuotesResolver } from "./quotes-resolver";

jest.mock("../../../services/grind/grant-xp-service");
jest.mock("../../../services/quotes/quote-feed-action");

const grantXp = grantXpService as jest.Mock;
const syncShared = syncQuoteSharedAction as jest.Mock;
const removeShared = removeQuoteSharedAction as jest.Mock;

const author = makeUser("author");
const stranger = makeUser("stranger");
const admin = makeUser("admin", Roles.Admin);

function makeQuote(over: Partial<Quote> = {}): Quote {
    return Object.assign(new Quote(), {
        id: "quote-1",
        text: "Il dort.",
        page: 42,
        isPrivate: false,
        hasSpoiler: false,
        user: author,
        book: makeBook({ pageCount: 300 }),
        ...over,
    });
}

const input = (over: Record<string, unknown> = {}) => ({
    bookId: "book-1",
    text: "Il dort.",
    ...over,
});

describe("QuotesResolver", () => {
    const resolver = new QuotesResolver();

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
        rateLimiter.reset();
        stubPersistence(Quote);
        jest.spyOn(Book, "findOne").mockResolvedValue(
            makeBook({ pageCount: 300 }),
        );
        jest.spyOn(QuoteLike, "delete").mockResolvedValue({
            raw: [],
            affected: 0,
        });
    });

    // Risque : une citation vide, hors du livre, ou de l'XP d'ajout rejouée.
    describe("addQuote", () => {
        it("refuse un visiteur", async () => {
            await expect(
                resolver.addQuote(input(), makeContext(null)),
            ).rejects.toMatchObject({ statusCode: 401 });
        });

        it("renvoie NOT_FOUND pour un livre inconnu", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(null);
            await expect(
                resolver.addQuote(input(), makeContext(author)),
            ).rejects.toMatchObject({ statusCode: 404 });
        });

        it("refuse un texte fait d'espaces", async () => {
            await expect(
                resolver.addQuote(
                    input({ text: "   \n " }),
                    makeContext(author),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("refuse une page au-delà du livre", async () => {
            await expect(
                resolver.addQuote(input({ page: 301 }), makeContext(author)),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("accepte toute page quand le nombre de pages est inconnu", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(
                makeBook({ pageCount: 0 }),
            );
            const quote = await resolver.addQuote(
                input({ page: 999 }),
                makeContext(author),
            );
            expect(quote.page).toBe(999);
        });

        it("accorde l'XP d'ajout une fois par livre", async () => {
            const quote = await resolver.addQuote(
                input({ text: "  Il dort.  " }),
                makeContext(author),
            );
            expect(quote.text).toBe("Il dort.");
            expect(grantXp).toHaveBeenCalledWith(
                author,
                UserActionType.QUOTE_ADDED,
                expect.objectContaining({ xpKey: "book:book-1" }),
            );
        });

        it("annonce l'XP gagnée seulement quand elle est accordée", async () => {
            grantXp.mockResolvedValueOnce(true);
            const first = await resolver.addQuote(input(), makeContext(author));
            grantXp.mockResolvedValueOnce(false);
            const second = await resolver.addQuote(
                input(),
                makeContext(author),
            );
            expect(first.xpGained).toBe(20);
            expect(second.xpGained).toBe(0);
        });

        it("ne publie pas une citation privée dans le fil", async () => {
            await resolver.addQuote(
                input({ isPrivate: true }),
                makeContext(author),
            );
            expect(syncShared).toHaveBeenCalledWith(
                expect.objectContaining({ isPrivate: true }),
                author,
                expect.objectContaining({ id: "book-1" }),
            );
        });
    });

    // Risque : un lecteur modifie la citation d'un autre, ou une citation
    // passée en privé garde ses likes (compteur révélateur).
    describe("updateQuote", () => {
        it("renvoie NOT_FOUND à un non-propriétaire en filtrant sur lui", async () => {
            const findOne = jest
                .spyOn(Quote, "findOne")
                .mockResolvedValue(null);
            await expect(
                resolver.updateQuote(
                    "quote-1",
                    { text: "Piraté" },
                    makeContext(stranger),
                ),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(findOne.mock.calls[0][0]).toMatchObject({
                where: { id: "quote-1", user: { id: "stranger" } },
            });
        });

        it("retire les likes d'une citation passée en privé", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(makeQuote());
            await resolver.updateQuote(
                "quote-1",
                { isPrivate: true },
                makeContext(author),
            );
            expect(QuoteLike.delete).toHaveBeenCalledWith({
                quote: { id: "quote-1" },
            });
        });

        it("republie une citation redevenue publique sans recréer de likes", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(
                makeQuote({ isPrivate: true }),
            );
            const quote = await resolver.updateQuote(
                "quote-1",
                { isPrivate: false },
                makeContext(author),
            );
            expect(quote.isPrivate).toBe(false);
            expect(syncShared).toHaveBeenCalledWith(
                expect.objectContaining({ isPrivate: false }),
                author,
                expect.objectContaining({ id: "book-1" }),
            );
            expect(QuoteLike.delete).not.toHaveBeenCalled();
        });

        it("retire les likes restants d'une citation déjà privée (reprise après échec)", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(
                makeQuote({ isPrivate: true }),
            );
            await resolver.updateQuote(
                "quote-1",
                { text: "Texte corrigé" },
                makeContext(author),
            );
            expect(QuoteLike.delete).toHaveBeenCalledWith({
                quote: { id: "quote-1" },
            });
        });

        it("refuse une page au-delà du livre", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(makeQuote());
            await expect(
                resolver.updateQuote(
                    "quote-1",
                    { page: 301 },
                    makeContext(author),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });
    });

    // Risque : un lecteur supprime la citation d'un autre, ou le fil garde une
    // citation supprimée.
    describe("deleteQuote", () => {
        beforeEach(() => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(makeQuote());
        });

        it("refuse un non-propriétaire", async () => {
            await expect(
                resolver.deleteQuote("quote-1", makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 403 });
            expect(removeShared).not.toHaveBeenCalled();
        });

        it("renvoie NOT_FOUND pour la citation privée d'un autre", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(
                makeQuote({ isPrivate: true }),
            );
            await expect(
                resolver.deleteQuote("quote-1", makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 404 });
        });

        it("laisse l'admin supprimer et retire l'action du fil", async () => {
            await expect(
                resolver.deleteQuote("quote-1", makeContext(admin)),
            ).resolves.toBe(true);
            expect(removeShared).toHaveBeenCalledWith("quote-1");
        });

        it("laisse l'auteur supprimer", async () => {
            await expect(
                resolver.deleteQuote("quote-1", makeContext(author)),
            ).resolves.toBe(true);
        });
    });

    // Risque : un auteur gonfle son XP en likant sa citation, un même lecteur
    // rapporte l'XP plusieurs fois, ou une citation privée est likée.
    describe("toggleQuoteLike", () => {
        const liker = makeUser("liker");

        beforeEach(() => {
            stubPersistence(QuoteLike);
            jest.spyOn(QuoteLike, "count").mockResolvedValue(3);
        });

        it("refuse de liker sa propre citation", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(makeQuote());
            await expect(
                resolver.toggleQuoteLike("quote-1", makeContext(author)),
            ).rejects.toMatchObject({ statusCode: 403 });
            expect(grantXp).not.toHaveBeenCalled();
        });

        it("renvoie NOT_FOUND pour une citation masquée, même au modérateur", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(
                makeQuote({ moderatedAt: new Date() }),
            );
            for (const viewer of [liker, makeUser("mod", Roles.Moderator)]) {
                await expect(
                    resolver.toggleQuoteLike("quote-1", makeContext(viewer)),
                ).rejects.toMatchObject({ statusCode: 404 });
            }
            expect(grantXp).not.toHaveBeenCalled();
        });

        it("renvoie NOT_FOUND pour la citation privée d'un autre", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(
                makeQuote({ isPrivate: true }),
            );
            await expect(
                resolver.toggleQuoteLike("quote-1", makeContext(liker)),
            ).rejects.toMatchObject({ statusCode: 404 });
        });

        it("refuse même à l'admin de liker une citation privée", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(
                makeQuote({ isPrivate: true }),
            );
            await expect(
                resolver.toggleQuoteLike("quote-1", makeContext(admin)),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(grantXp).not.toHaveBeenCalled();
        });

        it("récompense l'auteur d'un premier like avec une clé propre au lecteur", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(makeQuote());
            jest.spyOn(QuoteLike, "findOne").mockResolvedValue(null);

            const result = await resolver.toggleQuoteLike(
                "quote-1",
                makeContext(liker),
            );

            expect(result).toEqual({ likeCount: 3, likedByMe: true });
            expect(grantXp).toHaveBeenCalledWith(
                author,
                UserActionType.QUOTE_LIKE_RECEIVED,
                expect.objectContaining({
                    xpKey: "quote:quote-1:liker:liker",
                }),
            );
        });

        it("traite un double clic (like déjà enregistré en parallèle) comme aimé", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(makeQuote());
            jest.spyOn(QuoteLike, "findOne").mockResolvedValue(null);
            jest.spyOn(QuoteLike.prototype, "save").mockRejectedValue(
                Object.assign(new Error("duplicate key"), { code: "23505" }),
            );

            const result = await resolver.toggleQuoteLike(
                "quote-1",
                makeContext(liker),
            );

            expect(result).toEqual({ likeCount: 3, likedByMe: true });
        });

        it("retire un like existant sans XP", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(makeQuote());
            const existing = new QuoteLike();
            jest.spyOn(QuoteLike, "findOne").mockResolvedValue(existing);

            const result = await resolver.toggleQuoteLike(
                "quote-1",
                makeContext(liker),
            );

            expect(result.likedByMe).toBe(false);
            expect(QuoteLike.prototype.remove).toHaveBeenCalled();
            expect(grantXp).not.toHaveBeenCalled();
        });

        it("accepte un like sur la citation d'un compte effacé, sans XP", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(
                makeQuote({ user: null }),
            );
            jest.spyOn(QuoteLike, "findOne").mockResolvedValue(null);

            const result = await resolver.toggleQuoteLike(
                "quote-1",
                makeContext(liker),
            );

            expect(result.likedByMe).toBe(true);
            expect(grantXp).not.toHaveBeenCalled();
        });
    });

    // Risque : une liste publique renvoie la citation privée d'un autre.
    describe("bookQuotes", () => {
        function fakeQueryBuilder() {
            const conditions: { sql: string; params?: unknown }[] = [];
            const qb: Record<string, unknown> = {};
            const chain = () => qb;
            for (const method of [
                "leftJoinAndSelect",
                "orderBy",
                "addOrderBy",
                "addSelect",
                "offset",
                "limit",
            ]) {
                qb[method] = jest.fn(chain);
            }
            // Comme TypeORM : `where` remplace les conditions déjà posées.
            qb.where = jest.fn((sql: string, params?: unknown) => {
                conditions.length = 0;
                conditions.push({ sql, params });
                return qb;
            });
            qb.andWhere = jest.fn((sql: string, params?: unknown) => {
                conditions.push({ sql, params });
                return qb;
            });
            qb.getManyAndCount = jest.fn(async () => [[], 0]);
            return { qb, conditions };
        }

        it("ne montre au visiteur que les citations publiques", async () => {
            const { qb, conditions } = fakeQueryBuilder();
            jest.spyOn(Quote, "createQueryBuilder").mockReturnValue(
                qb as never,
            );

            await resolver.bookQuotes(
                "book-1",
                QuoteSort.LIKES,
                1,
                10,
                makeContext(null),
            );

            expect(conditions.map((c) => c.sql)).toContain(
                "quote.isPrivate = false",
            );
        });

        it("montre au lecteur ses propres citations privées", async () => {
            const { qb, conditions } = fakeQueryBuilder();
            jest.spyOn(Quote, "createQueryBuilder").mockReturnValue(
                qb as never,
            );

            await resolver.bookQuotes(
                "book-1",
                QuoteSort.RECENT,
                1,
                10,
                makeContext(stranger),
            );

            expect(conditions).toContainEqual({
                sql: "(quote.isPrivate = false OR quote.userId = :quoteViewerId)",
                params: { quoteViewerId: "stranger" },
            });
        });

        it("ne filtre pas pour l'admin", async () => {
            const { qb, conditions } = fakeQueryBuilder();
            jest.spyOn(Quote, "createQueryBuilder").mockReturnValue(
                qb as never,
            );

            await resolver.bookQuotes(
                "book-1",
                QuoteSort.LIKES,
                1,
                10,
                makeContext(admin),
            );

            expect(conditions.some((c) => c.sql.includes("isPrivate"))).toBe(
                false,
            );
        });
    });
});
