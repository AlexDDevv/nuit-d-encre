import { User } from "../../database/entities/user/user";
import { ReadingSession } from "../../database/entities/user/reading-session";
import { exportUserData } from "./export-service";

jest.mock("../../database/entities/user/user");
jest.mock("../../database/entities/user/reading-session");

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

    it("échoue si l'utilisateur est introuvable", async () => {
        (User.findOne as jest.Mock) = jest.fn().mockResolvedValue(null);
        await expect(exportUserData("nope")).rejects.toThrow();
    });
});
