import { Book } from "../../../database/entities/book/book";
import { BookReview } from "../../../database/entities/book/bookReview";
import { Report } from "../../../database/entities/moderation/report";
import { User } from "../../../database/entities/user/user";
import { dataSource } from "../../../database/config/datasource";
import { makeBook, makeContext, makeUser } from "../../../test/factories";
import { Roles } from "../../../types/types";
import type { ReportReason } from "../../../types/moderation";
import { ModerationResolver } from "./moderation-resolver";

jest.mock("../../../database/config/datasource", () => ({
    dataSource: { transaction: jest.fn() },
}));

const transactionMock = dataSource.transaction as jest.Mock;

const author = makeUser("author");
const reader = makeUser("reader");
const moderator = makeUser("moderator", Roles.Moderator);
const admin = makeUser("admin", Roles.Admin);

function makeReview(over: Partial<BookReview> = {}): BookReview {
    return Object.assign(new BookReview(), {
        id: "review-1",
        rating: 1,
        user: author,
        book: makeBook(),
        moderatedAt: null,
        moderationReason: null,
        ...over,
    });
}

const openReports = (...reasons: ReportReason[]) =>
    reasons.map((reason, i) =>
        Object.assign(new Report(), {
            id: `report-${i}`,
            reason,
            status: "OPEN",
        }),
    );

const decision = (over: Record<string, unknown> = {}) => ({
    targetType: "REVIEW" as const,
    targetId: "review-1",
    action: "HIDE" as const,
    ...over,
});

describe("ModerationResolver", () => {
    const resolver = new ModerationResolver();
    let update: jest.Mock;

    beforeEach(() => {
        jest.restoreAllMocks();
        update = jest.fn();
        transactionMock.mockImplementation(async (callback) =>
            callback({ update }),
        );
        jest.spyOn(BookReview, "findOne").mockResolvedValue(makeReview());
        jest.spyOn(Report, "find").mockResolvedValue(
            openReports("SPAM", "HARASSMENT", "HARASSMENT"),
        );
    });

    /** Valeurs écrites sur une entité par la décision. */
    const written = (entity: unknown) =>
        update.mock.calls
            .filter(([target]) => target === entity)
            .map(([, , values]) => values);

    // Risque : un lecteur masque le contenu d'un autre, un modérateur juge un
    // contenu de l'admin ou le sien, ou un masquage sans motif.
    describe("moderateContent", () => {
        it("refuse un lecteur", async () => {
            await expect(
                resolver.moderateContent(decision(), makeContext(reader)),
            ).rejects.toMatchObject({ statusCode: 403 });
            expect(update).not.toHaveBeenCalled();
        });

        it("refuse au modérateur un contenu de l'admin", async () => {
            jest.spyOn(BookReview, "findOne").mockResolvedValue(
                makeReview({ user: admin }),
            );
            await expect(
                resolver.moderateContent(decision(), makeContext(moderator)),
            ).rejects.toMatchObject({ statusCode: 403 });
        });

        it("refuse au modérateur son propre contenu", async () => {
            jest.spyOn(BookReview, "findOne").mockResolvedValue(
                makeReview({ user: moderator }),
            );
            await expect(
                resolver.moderateContent(decision(), makeContext(moderator)),
            ).rejects.toMatchObject({ statusCode: 403 });
        });

        it("masque avec le motif le plus fréquent et ferme les signalements", async () => {
            await expect(
                resolver.moderateContent(decision(), makeContext(moderator)),
            ).resolves.toBe(true);
            expect(written(BookReview)).toEqual([
                {
                    moderatedAt: expect.any(Date),
                    moderationReason: "HARASSMENT",
                },
            ]);
            expect(written(Report)).toEqual([
                {
                    status: "HIDDEN",
                    resolvedAt: expect.any(Date),
                    resolvedBy: moderator,
                },
            ]);
        });

        it("laisse l'admin juger le contenu d'un modérateur", async () => {
            jest.spyOn(BookReview, "findOne").mockResolvedValue(
                makeReview({ user: moderator }),
            );
            await expect(
                resolver.moderateContent(
                    decision({ reason: "SPAM" }),
                    makeContext(admin),
                ),
            ).resolves.toBe(true);
            expect(written(BookReview)[0]).toMatchObject({
                moderationReason: "SPAM",
            });
        });

        it("classe sans toucher au contenu", async () => {
            await resolver.moderateContent(
                decision({ action: "DISMISS" }),
                makeContext(moderator),
            );
            expect(written(BookReview)).toEqual([]);
            expect(written(Report)[0]).toMatchObject({ status: "DISMISSED" });
        });

        /** Signalements ouverts d'un contenu supprimé depuis, auteur connu. */
        const orphanReports = (owner: User) =>
            openReports("SPAM").map((r) =>
                Object.assign(r, { targetOwner: owner }),
            );

        it("classe les signalements d'un contenu supprimé depuis", async () => {
            jest.spyOn(BookReview, "findOne").mockResolvedValue(null);
            jest.spyOn(Report, "find").mockResolvedValue(orphanReports(author));
            await resolver.moderateContent(
                decision({ action: "DISMISS" }),
                makeContext(moderator),
            );
            expect(written(Report)[0]).toMatchObject({ status: "DISMISSED" });
        });

        it("refuse au modérateur de classer un contenu supprimé de l'admin", async () => {
            jest.spyOn(BookReview, "findOne").mockResolvedValue(null);
            jest.spyOn(Report, "find").mockResolvedValue(orphanReports(admin));
            await expect(
                resolver.moderateContent(
                    decision({ action: "DISMISS" }),
                    makeContext(moderator),
                ),
            ).rejects.toMatchObject({ statusCode: 403 });
            expect(update).not.toHaveBeenCalled();
        });

        it("refuse une décision sans signalement ouvert", async () => {
            jest.spyOn(Report, "find").mockResolvedValue([]);
            await expect(
                resolver.moderateContent(decision(), makeContext(moderator)),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("refuse de masquer une fiche du catalogue", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(makeBook());
            await expect(
                resolver.moderateContent(
                    decision({ targetType: "BOOK", targetId: "book-1" }),
                    makeContext(moderator),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("refuse de marquer « corrigé » un contenu qui n'est pas une fiche", async () => {
            await expect(
                resolver.moderateContent(
                    decision({ action: "RESOLVE" }),
                    makeContext(moderator),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("refuse un motif qui ne convient pas au contenu", async () => {
            await expect(
                resolver.moderateContent(
                    decision({ reason: "WRONG_INFO" }),
                    makeContext(moderator),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("masque un profil et réinitialise son pseudo sur demande", async () => {
            const target = Object.assign(makeUser("a1b2c3d4-0000"), {
                userName: "Injure",
                profileModeratedAt: null,
            });
            jest.spyOn(User, "findOne").mockResolvedValue(target);
            await resolver.moderateContent(
                decision({
                    targetType: "PROFILE",
                    targetId: target.id,
                    resetUserName: true,
                }),
                makeContext(moderator),
            );
            expect(written(User)).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        profileModeratedAt: expect.any(Date),
                        profileModerationReason: "HARASSMENT",
                    }),
                    { userName: "Lecteur-a1b2" },
                ]),
            );
        });

        it("ne réinitialise pas le pseudo d'un autre contenu que le profil", async () => {
            await expect(
                resolver.moderateContent(
                    decision({ resetUserName: true }),
                    makeContext(moderator),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });
    });

    // Risque : un lecteur ou un modérateur démasque ce qu'il ne doit pas.
    describe("unhideContent", () => {
        const target = { targetType: "REVIEW" as const, targetId: "review-1" };

        beforeEach(() => {
            jest.spyOn(BookReview, "findOne").mockResolvedValue(
                makeReview({
                    moderatedAt: new Date(),
                    moderationReason: "SPAM",
                }),
            );
        });

        it("refuse un lecteur", async () => {
            await expect(
                resolver.unhideContent(target, makeContext(reader)),
            ).rejects.toMatchObject({ statusCode: 403 });
        });

        it("refuse au modérateur son propre contenu", async () => {
            jest.spyOn(BookReview, "findOne").mockResolvedValue(
                makeReview({ user: moderator, moderatedAt: new Date() }),
            );
            await expect(
                resolver.unhideContent(target, makeContext(moderator)),
            ).rejects.toMatchObject({ statusCode: 403 });
        });

        it("lève le masquage", async () => {
            await resolver.unhideContent(target, makeContext(moderator));
            expect(written(BookReview)).toEqual([
                { moderatedAt: null, moderationReason: null },
            ]);
        });

        it("refuse un contenu qui n'est pas masqué", async () => {
            jest.spyOn(BookReview, "findOne").mockResolvedValue(makeReview());
            await expect(
                resolver.unhideContent(target, makeContext(moderator)),
            ).rejects.toMatchObject({ statusCode: 400 });
        });
    });
});
