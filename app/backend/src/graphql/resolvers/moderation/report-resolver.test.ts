import { BookReview } from "../../../database/entities/book/bookReview";
import { Quote } from "../../../database/entities/book/quote";
import { Report } from "../../../database/entities/moderation/report";
import { ReadingSession } from "../../../database/entities/user/reading-session";
import { User } from "../../../database/entities/user/user";
import { rateLimiter } from "../../../middlewares/rate-limiter";
import {
    makeBook,
    makeContext,
    makeUser,
    stubPersistence,
} from "../../../test/factories";
import { ReportResolver } from "./report-resolver";

const author = makeUser("author");
const reader = makeUser("reader");

function makeReview(over: Partial<BookReview> = {}): BookReview {
    return Object.assign(new BookReview(), {
        id: "review-1",
        rating: 2,
        reviewText: "Texte injurieux",
        user: author,
        book: makeBook(),
        moderatedAt: null,
        moderationReason: null,
        ...over,
    });
}

function makeQuote(over: Partial<Quote> = {}): Quote {
    return Object.assign(new Quote(), {
        id: "quote-1",
        text: "Il dort.",
        isPrivate: false,
        hasSpoiler: false,
        user: author,
        moderatedAt: null,
        ...over,
    });
}

function makeSession(isShared: boolean, isLibraryPublic = true) {
    const owner = Object.assign(makeUser("author"), { isLibraryPublic });
    return Object.assign(new ReadingSession(), {
        id: "session-1",
        note: "Une note",
        isShared,
        moderatedAt: null,
        userBook: { id: "ub-1", user: owner },
    });
}

const input = (over: Record<string, unknown> = {}) => ({
    targetType: "REVIEW" as const,
    targetId: "review-1",
    reason: "HARASSMENT" as const,
    ...over,
});

describe("ReportResolver", () => {
    const resolver = new ReportResolver();
    let save: jest.SpyInstance;

    beforeEach(() => {
        jest.restoreAllMocks();
        rateLimiter.reset();
        ({ save } = stubPersistence(Report));
        jest.spyOn(BookReview, "findOne").mockResolvedValue(makeReview());
    });

    const savedReport = () => save.mock.contexts[0] as Report;

    // Risque : signaler sans compte, signaler ce qu'on ne voit pas (et
    // apprendre ainsi qu'il existe), ou noyer la file sous les doublons.
    describe("reportContent", () => {
        it("refuse un visiteur", async () => {
            await expect(
                resolver.reportContent(input(), makeContext(null)),
            ).rejects.toMatchObject({ statusCode: 401 });
        });

        it("renvoie NOT_FOUND pour une citation privée d'un autre", async () => {
            jest.spyOn(Quote, "findOne").mockResolvedValue(
                makeQuote({ isPrivate: true }),
            );
            await expect(
                resolver.reportContent(
                    input({ targetType: "QUOTE", targetId: "quote-1" }),
                    makeContext(reader),
                ),
            ).rejects.toMatchObject({ statusCode: 404 });
        });

        it("renvoie NOT_FOUND pour un contenu déjà masqué", async () => {
            jest.spyOn(BookReview, "findOne").mockResolvedValue(
                makeReview({ moderatedAt: new Date() }),
            );
            await expect(
                resolver.reportContent(input(), makeContext(reader)),
            ).rejects.toMatchObject({ statusCode: 404 });
        });

        it("renvoie NOT_FOUND pour une note de carnet non partagée", async () => {
            jest.spyOn(ReadingSession, "findOne").mockResolvedValue(
                makeSession(false),
            );
            await expect(
                resolver.reportContent(
                    input({
                        targetType: "READING_NOTE",
                        targetId: "session-1",
                    }),
                    makeContext(reader),
                ),
            ).rejects.toMatchObject({ statusCode: 404 });
        });

        it("renvoie NOT_FOUND pour un profil inconnu", async () => {
            jest.spyOn(User, "findOne").mockResolvedValue(null);
            await expect(
                resolver.reportContent(
                    input({ targetType: "PROFILE", targetId: "ghost" }),
                    makeContext(reader),
                ),
            ).rejects.toMatchObject({ statusCode: 404 });
        });

        it("refuse de signaler son propre contenu", async () => {
            await expect(
                resolver.reportContent(input(), makeContext(author)),
            ).rejects.toMatchObject({ statusCode: 403 });
        });

        it("refuse un motif qui ne convient pas à la cible", async () => {
            await expect(
                resolver.reportContent(
                    input({ reason: "WRONG_INFO" }),
                    makeContext(reader),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("exige une précision pour le motif « Autre »", async () => {
            await expect(
                resolver.reportContent(
                    input({ reason: "OTHER", details: "   " }),
                    makeContext(reader),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("refuse un second signalement ouvert du même contenu", async () => {
            save.mockRejectedValue(
                Object.assign(new Error("duplicate key"), { code: "23505" }),
            );
            await expect(
                resolver.reportContent(input(), makeContext(reader)),
            ).rejects.toMatchObject({ statusCode: 409 });
        });

        it("enregistre un signalement ouvert rattaché à l'auteur du contenu", async () => {
            await expect(
                resolver.reportContent(
                    input({ details: "  Insultes  " }),
                    makeContext(reader),
                ),
            ).resolves.toBe(true);
            expect(savedReport()).toMatchObject({
                targetType: "REVIEW",
                targetId: "review-1",
                reason: "HARASSMENT",
                details: "Insultes",
                reporter: { id: "reader" },
                targetOwner: { id: "author" },
            });
        });

        it("limite le nombre de signalements par compte", async () => {
            for (let i = 0; i < 10; i++) {
                await resolver.reportContent(input(), makeContext(reader));
            }
            await expect(
                resolver.reportContent(input(), makeContext(reader)),
            ).rejects.toMatchObject({ statusCode: 429 });
        });
    });
});
