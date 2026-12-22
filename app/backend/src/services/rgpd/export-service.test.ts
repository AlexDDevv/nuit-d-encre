import { User } from "../../database/entities/user/user";
import { ReadingSession } from "../../database/entities/user/reading-session";
import { Quote } from "../../database/entities/book/quote";
import { QuoteLike } from "../../database/entities/book/quote-like";
import { BookList } from "../../database/entities/book/book-list";
import { XpGrant } from "../../database/entities/user/xp-grant";
import { exportUserData } from "./export-service";

jest.mock("../../database/entities/user/user");
jest.mock("../../database/entities/user/reading-session");
jest.mock("../../database/entities/book/quote");
jest.mock("../../database/entities/book/quote-like");
jest.mock("../../database/entities/book/book-list");
jest.mock("../../database/entities/user/xp-grant");

beforeEach(() => {
    (Quote.find as jest.Mock) = jest.fn().mockResolvedValue([]);
    (QuoteLike.count as jest.Mock) = jest.fn().mockResolvedValue(0);
    (BookList.find as jest.Mock) = jest.fn().mockResolvedValue([]);
    (XpGrant.find as jest.Mock) = jest.fn().mockResolvedValue([]);
});

// Risque : l'export RGPD omet des données ou contient le hash du mot de passe.
describe("exportUserData", () => {
    it("agrège le profil et les contributions en un JSON structuré", async () => {
        const fakeUser = {
            id: "u1",
            email: "reader@example.com",
            userName: "Reader",
            bio: "J'aime lire",
            level: 3,
            xp: 420,
            createdAt: new Date("2025-01-01T00:00:00.000Z"),
            userBooks: [{ id: "ub1", status: "read" }],
            bookReviews: [{ id: "r1", rating: 5, reviewText: "Super" }],
            bookRecommendations: [],
            bookReviewVotes: [],
            actions: [{ type: "BOOK_ADDED", xp: 50 }],
            following: [],
            followers: [],
            books: [],
            authors: [],
        };

        (User.findOne as jest.Mock) = jest.fn().mockResolvedValue(fakeUser);
        (ReadingSession.find as jest.Mock) = jest.fn().mockResolvedValue([]);

        const json = await exportUserData("u1");
        const parsed = JSON.parse(json);

        expect(parsed.profil.email).toBe("reader@example.com");
        expect(parsed.profil.hashedPassword).toBeUndefined();
        expect(parsed.bibliotheque).toHaveLength(1);
        expect(parsed.critiques[0].rating).toBe(5);
        expect(parsed.journalActivite[0].type).toBe("BOOK_ADDED");
    });

    it("inclut la note et le partage des sessions du carnet de lecture", async () => {
        (User.findOne as jest.Mock) = jest.fn().mockResolvedValue({
            id: "u1",
            email: "reader@example.com",
            userName: "Reader",
        });
        (ReadingSession.find as jest.Mock) = jest.fn().mockResolvedValue([
            {
                userBook: { book: { title: "Dune" } },
                readingNumber: 2,
                page: 120,
                readOn: "2026-11-28",
                note: "Passage sur les vers",
                isShared: true,
            },
        ]);

        const parsed = JSON.parse(await exportUserData("u1"));

        expect(ReadingSession.find).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { userBook: { user: { id: "u1" } } },
            }),
        );
        expect(parsed.carnetDeLecture).toEqual([
            {
                livre: "Dune",
                lecture: 2,
                page: 120,
                date: "2026-11-28",
                note: "Passage sur les vers",
                partagee: true,
            },
        ]);
    });

    it("inclut les citations, privées comprises, et le nombre de likes donnés", async () => {
        (User.findOne as jest.Mock) = jest.fn().mockResolvedValue({
            id: "u1",
            email: "reader@example.com",
            userName: "Reader",
        });
        (ReadingSession.find as jest.Mock) = jest.fn().mockResolvedValue([]);
        const createdAt = new Date("2026-12-01T10:00:00.000Z");
        (Quote.find as jest.Mock) = jest.fn().mockResolvedValue([
            {
                text: "Il dort.",
                page: 42,
                isPrivate: true,
                hasSpoiler: false,
                book: { title: "Les Misérables" },
                createdAt,
                updatedAt: createdAt,
            },
        ]);
        (QuoteLike.count as jest.Mock) = jest.fn().mockResolvedValue(7);

        const parsed = JSON.parse(await exportUserData("u1"));

        expect(Quote.find).toHaveBeenCalledWith(
            expect.objectContaining({ where: { user: { id: "u1" } } }),
        );
        expect(parsed.citations).toEqual([
            {
                texte: "Il dort.",
                page: 42,
                livre: "Les Misérables",
                privee: true,
                spoiler: false,
                creeLe: createdAt.toISOString(),
                modifieLe: createdAt.toISOString(),
            },
        ]);
        expect(parsed.citationsAimees).toBe(7);
    });

    it("inclut les listes, privées comprises, avec leurs livres dans l'ordre", async () => {
        (User.findOne as jest.Mock) = jest.fn().mockResolvedValue({
            id: "u1",
            userName: "Reader",
        });
        (ReadingSession.find as jest.Mock) = jest.fn().mockResolvedValue([]);
        const createdAt = new Date("2026-12-01T10:00:00.000Z");
        (BookList.find as jest.Mock) = jest.fn().mockResolvedValue([
            {
                name: "Polars nordiques",
                description: null,
                isPrivate: true,
                createdAt,
                updatedAt: createdAt,
                items: [
                    { position: 1, note: null, book: { title: "Neige" } },
                    { position: 0, note: "À offrir", book: { title: "Glace" } },
                ],
            },
        ]);

        const parsed = JSON.parse(await exportUserData("u1"));

        expect(BookList.find).toHaveBeenCalledWith(
            expect.objectContaining({ where: { user: { id: "u1" } } }),
        );
        expect(parsed.listes).toEqual([
            {
                nom: "Polars nordiques",
                description: null,
                privee: true,
                creeLe: createdAt.toISOString(),
                modifieLe: createdAt.toISOString(),
                livres: [
                    { titre: "Glace", position: 0, mot: "À offrir" },
                    { titre: "Neige", position: 1, mot: null },
                ],
            },
        ]);
    });

    it("échoue si l'utilisateur est introuvable", async () => {
        (User.findOne as jest.Mock) = jest.fn().mockResolvedValue(null);
        await expect(exportUserData("nope")).rejects.toThrow();
    });
});

// Risque : les clés d'XP, conservées tant que le compte existe (au-delà des
// 13 mois du journal), échappent au droit d'accès.
describe("exportUserData — récompenses d'XP", () => {
    it("exporte le type et la cible de chaque récompense accordée", async () => {
        (User.findOne as jest.Mock) = jest.fn().mockResolvedValue({
            id: "u1",
            email: "reader@example.com",
        });
        (ReadingSession.find as jest.Mock) = jest.fn().mockResolvedValue([]);
        (XpGrant.find as jest.Mock) = jest
            .fn()
            .mockResolvedValue([
                { id: "g1", type: "BOOK_FINISHED", xpKey: "book:b1" },
            ]);

        const parsed = JSON.parse(await exportUserData("u1"));

        expect(parsed.recompensesXp).toEqual([
            { type: "BOOK_FINISHED", cle: "book:b1" },
        ]);
    });
});

// Risque : les signalements envoyés et le masquage de ses propres contenus
// échappent au droit d'accès.
describe("exportUserData — modération", () => {
    it("exporte les signalements envoyés et le masquage de ses contenus", async () => {
        const hiddenAt = new Date("2026-12-10T10:00:00.000Z");
        (User.findOne as jest.Mock) = jest.fn().mockResolvedValue({
            id: "u1",
            email: "reader@example.com",
            profileModeratedAt: hiddenAt,
            profileModerationReason: "HARASSMENT",
            reportsSent: [
                {
                    targetType: "QUOTE",
                    targetId: "q9",
                    reason: "SPAM",
                    details: "Publicité",
                    status: "HIDDEN",
                    createdAt: hiddenAt,
                    resolvedAt: hiddenAt,
                },
            ],
        });
        (ReadingSession.find as jest.Mock) = jest.fn().mockResolvedValue([]);
        (Quote.find as jest.Mock) = jest.fn().mockResolvedValue([
            {
                text: "Il dort.",
                book: { title: "Dune" },
                moderatedAt: hiddenAt,
                moderationReason: "UNMARKED_SPOILER",
            },
        ]);

        const parsed = JSON.parse(await exportUserData("u1"));

        expect(parsed.signalements).toEqual([
            {
                contenu: "QUOTE",
                idContenu: "q9",
                motif: "SPAM",
                precision: "Publicité",
                statut: "HIDDEN",
                envoyeLe: hiddenAt.toISOString(),
                traiteLe: hiddenAt.toISOString(),
            },
        ]);
        expect(parsed.profil.masquage).toEqual({
            le: hiddenAt.toISOString(),
            motif: "HARASSMENT",
        });
        expect(parsed.citations[0].masquage).toEqual({
            le: hiddenAt.toISOString(),
            motif: "UNMARKED_SPOILER",
        });
    });

    it("inclut les imports de bibliothèque et ce que disait le fichier", async () => {
        const createdAt = new Date("2026-12-22T10:00:00.000Z");
        (User.findOne as jest.Mock) = jest.fn().mockResolvedValue({
            id: "u1",
            email: "reader@example.com",
            userName: "Reader",
            libraryImports: [
                {
                    createdAt,
                    finishedAt: null,
                    includeRatings: true,
                    rows: [
                        {
                            position: 1,
                            title: "Dune",
                            author: "Frank Herbert",
                            isbn13: null,
                            status: "read",
                            finishedAt: "2019-05-02",
                            addedOn: "2018-01-01",
                            rating: 5,
                            state: "NOT_FOUND",
                        },
                        { position: 0, title: "1984", author: "George Orwell" },
                    ],
                },
            ],
        });
        (ReadingSession.find as jest.Mock) = jest.fn().mockResolvedValue([]);

        const parsed = JSON.parse(await exportUserData("u1"));

        const [libraryImport] = parsed.importsDeBibliotheque;
        expect(libraryImport).toMatchObject({
            lanceLe: createdAt.toISOString(),
            notesReprises: true,
        });
        expect(
            libraryImport.livres.map((b: { titre: string }) => b.titre),
        ).toEqual(["1984", "Dune"]);
        expect(libraryImport.livres[1]).toMatchObject({
            auteur: "Frank Herbert",
            statut: "read",
            luLe: "2019-05-02",
            ajouteLe: "2018-01-01",
            note: 5,
            resultat: "NOT_FOUND",
        });
    });
});
