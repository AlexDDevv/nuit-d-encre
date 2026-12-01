import { Book } from "../../../database/entities/book/book";
import { ReadingSession } from "../../../database/entities/user/reading-session";
import { User } from "../../../database/entities/user/user";
import { UserActions } from "../../../database/entities/user/user-actions";
import { UserBook } from "../../../database/entities/user/user-book";
import { grantReadingProgressXp } from "../../../services/reading/reading-xp-service";
import {
    makeContext,
    makeUser,
    stubPersistence,
} from "../../../test/factories";
import { ReadingStatus, UserActionType } from "../../../types/types";
import { ReadingSessionsResolver } from "./reading-sessions-resolver";

jest.mock("../../../services/reading/reading-xp-service");
const grantProgress = grantReadingProgressXp as jest.Mock;

function makeUserBook(
    owner: User,
    status: ReadingStatus,
    pageCount: number,
): UserBook {
    const book = new Book();
    book.id = "book-1";
    book.title = "Dune";
    book.pageCount = pageCount;
    const userBook = new UserBook();
    userBook.id = "ub-1";
    userBook.user = owner;
    userBook.book = book;
    userBook.status = status;
    userBook.readingNumber = 1;
    userBook.startedAt = null;
    return userBook;
}

function makeSession(over: Partial<ReadingSession> = {}): ReadingSession {
    return Object.assign(new ReadingSession(), {
        id: "s-1",
        readingNumber: 1,
        page: 50,
        readOn: "2026-11-20",
        note: null,
        isShared: false,
        createdAt: new Date("2026-11-20T10:00:00Z"),
        ...over,
    });
}

describe("ReadingSessionsResolver", () => {
    const resolver = new ReadingSessionsResolver();
    const owner = makeUser("owner");
    const stranger = makeUser("stranger");

    let actionSave: jest.SpyInstance;
    let actionDelete: jest.SpyInstance;

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
        jest.useFakeTimers().setSystemTime(new Date("2026-11-25T12:00:00Z"));
        grantProgress.mockResolvedValue({ xp: 0, streakDays: 0 });
        stubPersistence(UserBook);
        stubPersistence(ReadingSession);
        actionSave = jest
            .spyOn(UserActions.prototype, "save")
            .mockImplementation(async function (this: unknown) {
                return this as UserActions;
            });
        actionDelete = jest
            .spyOn(UserActions, "delete")
            .mockResolvedValue({ raw: [], affected: 1 });
        jest.spyOn(UserActions, "findOne").mockResolvedValue(null);
    });

    afterEach(() => jest.useRealTimers());

    // Risque : un tiers écrit ou lit le carnet d'un autre.
    describe("accès", () => {
        it("refuse un visiteur", async () => {
            await expect(
                resolver.addReadingSession(
                    { userBookId: "ub-1", page: 10 },
                    makeContext(null),
                ),
            ).rejects.toMatchObject({ statusCode: 401 });
        });

        it("renvoie 404 à un non-propriétaire (le where porte sur le propriétaire)", async () => {
            const find = jest
                .spyOn(UserBook, "findOne")
                .mockResolvedValue(null);

            await expect(
                resolver.addReadingSession(
                    { userBookId: "ub-1", page: 10 },
                    makeContext(stranger),
                ),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(find.mock.calls[0][0]).toMatchObject({
                where: { id: "ub-1", user: { id: "stranger" } },
            });
        });

        it("refuse la lecture du carnet d'une bibliothèque privée", async () => {
            owner.isLibraryPublic = false;
            jest.spyOn(UserBook, "findOne").mockResolvedValue(
                makeUserBook(owner, ReadingStatus.READING, 100),
            );
            const find = jest.spyOn(ReadingSession, "find");

            await expect(
                resolver.readingSessions(
                    { userBookId: "ub-1" },
                    makeContext(stranger),
                ),
            ).rejects.toMatchObject({ statusCode: 403 });
            expect(find).not.toHaveBeenCalled();
        });

        it("masque les notes non partagées d'une bibliothèque publique", async () => {
            owner.isLibraryPublic = true;
            jest.spyOn(UserBook, "findOne").mockResolvedValue(
                makeUserBook(owner, ReadingStatus.READING, 100),
            );
            jest.spyOn(ReadingSession, "find").mockResolvedValue([
                makeSession({ id: "a", note: "privée", isShared: false }),
                makeSession({ id: "b", note: "publique", isShared: true }),
            ]);

            const result = await resolver.readingSessions(
                { userBookId: "ub-1" },
                makeContext(stranger),
            );

            expect(result.map((s) => s.note)).toEqual([null, "publique"]);
        });

        it("laisse le propriétaire lire ses notes privées", async () => {
            owner.isLibraryPublic = false;
            jest.spyOn(UserBook, "findOne").mockResolvedValue(
                makeUserBook(owner, ReadingStatus.READING, 100),
            );
            jest.spyOn(ReadingSession, "find").mockResolvedValue([
                makeSession({ note: "privée" }),
            ]);

            const result = await resolver.readingSessions(
                { userBookId: "ub-1" },
                makeContext(owner),
            );

            expect(result[0].note).toBe("privée");
        });
    });

    // Risque : progression mal bornée, XP sur une page en baisse, statut incohérent.
    describe("addReadingSession", () => {
        it("refuse une page au-delà du nombre de pages du livre", async () => {
            jest.spyOn(UserBook, "findOne").mockResolvedValue(
                makeUserBook(owner, ReadingStatus.READING, 412),
            );

            await expect(
                resolver.addReadingSession(
                    { userBookId: "ub-1", page: 413 },
                    makeContext(owner),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("accepte 900 pages quand le livre n'en déclare aucune", async () => {
            jest.spyOn(UserBook, "findOne").mockResolvedValue(
                makeUserBook(owner, ReadingStatus.READING, 0),
            );
            jest.spyOn(ReadingSession, "findOne").mockResolvedValue(null);

            const session = await resolver.addReadingSession(
                { userBookId: "ub-1", page: 900 },
                makeContext(owner),
            );

            expect(session.page).toBe(900);
        });

        it("refuse un jour de lecture dans le futur", async () => {
            await expect(
                resolver.addReadingSession(
                    { userBookId: "ub-1", page: 10, readOn: "2026-11-26" },
                    makeContext(owner),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("passe un livre à lire en cours de lecture, démarré le jour de la séance", async () => {
            const userBook = makeUserBook(owner, ReadingStatus.TO_READ, 300);
            jest.spyOn(UserBook, "findOne").mockResolvedValue(userBook);
            jest.spyOn(ReadingSession, "findOne").mockResolvedValue(null);

            await resolver.addReadingSession(
                { userBookId: "ub-1", page: 20, readOn: "2026-11-24" },
                makeContext(owner),
            );

            expect(userBook.status).toBe(ReadingStatus.READING);
            expect(userBook.startedAt).toBe("2026-11-24");
        });

        it("ne change pas le statut d'un livre lu", async () => {
            const userBook = makeUserBook(owner, ReadingStatus.READ, 300);
            jest.spyOn(UserBook, "findOne").mockResolvedValue(userBook);
            jest.spyOn(ReadingSession, "findOne").mockResolvedValue(null);

            await resolver.addReadingSession(
                { userBookId: "ub-1", page: 20 },
                makeContext(owner),
            );

            expect(userBook.status).toBe(ReadingStatus.READ);
        });

        it("ne récompense pas une page égale à la précédente", async () => {
            jest.spyOn(UserBook, "findOne").mockResolvedValue(
                makeUserBook(owner, ReadingStatus.READING, 300),
            );
            jest.spyOn(ReadingSession, "findOne").mockResolvedValue(
                makeSession({ page: 120 }),
            );

            await resolver.addReadingSession(
                { userBookId: "ub-1", page: 120 },
                makeContext(owner),
            );

            expect(grantProgress).toHaveBeenCalledWith(
                owner,
                "2026-11-25",
                false,
            );
        });

        it("récompense une page en avance sur la précédente", async () => {
            jest.spyOn(UserBook, "findOne").mockResolvedValue(
                makeUserBook(owner, ReadingStatus.READING, 300),
            );
            jest.spyOn(ReadingSession, "findOne").mockResolvedValue(
                makeSession({ page: 120 }),
            );

            await resolver.addReadingSession(
                { userBookId: "ub-1", page: 121 },
                makeContext(owner),
            );

            expect(grantProgress).toHaveBeenCalledWith(
                owner,
                "2026-11-25",
                true,
            );
        });

        it("crée l'action de fil d'une note partagée, sans le texte de la note", async () => {
            jest.spyOn(UserBook, "findOne").mockResolvedValue(
                makeUserBook(owner, ReadingStatus.READING, 300),
            );
            jest.spyOn(ReadingSession, "findOne").mockResolvedValue(null);

            await resolver.addReadingSession(
                {
                    userBookId: "ub-1",
                    page: 40,
                    note: "secret de l'intrigue",
                    isShared: true,
                },
                makeContext(owner),
            );

            expect(actionSave).toHaveBeenCalledTimes(1);
            const action = actionSave.mock.instances[0] as UserActions;
            expect(action.type).toBe(UserActionType.READING_NOTE_SHARED);
            expect(action.xp).toBe(0);
            expect(action.metadata).not.toContain("secret");
        });

        it("ne crée pas d'action de fil pour une note faite d'espaces", async () => {
            jest.spyOn(UserBook, "findOne").mockResolvedValue(
                makeUserBook(owner, ReadingStatus.READING, 300),
            );
            jest.spyOn(ReadingSession, "findOne").mockResolvedValue(null);

            const session = await resolver.addReadingSession(
                { userBookId: "ub-1", page: 40, note: "   ", isShared: true },
                makeContext(owner),
            );

            expect(session.note).toBeNull();
            expect(actionSave).not.toHaveBeenCalled();
        });
    });

    // Risque : une note dépubliée reste visible dans le fil d'activité.
    describe("updateReadingSession", () => {
        function stubOwnedSession(over: Partial<ReadingSession>) {
            const session = makeSession({
                note: "une note",
                isShared: true,
                ...over,
            });
            session.userBook = makeUserBook(owner, ReadingStatus.READING, 300);
            jest.spyOn(ReadingSession, "findOne")
                .mockResolvedValueOnce(session)
                .mockResolvedValue(null);
            jest.spyOn(UserActions, "findOne").mockResolvedValue(
                new UserActions(),
            );
            return session;
        }

        it("supprime l'action quand la session n'est plus partagée", async () => {
            stubOwnedSession({});

            await resolver.updateReadingSession(
                { id: "s-1", isShared: false },
                makeContext(owner),
            );

            expect(actionDelete).toHaveBeenCalledWith({
                type: UserActionType.READING_NOTE_SHARED,
                targetId: "s-1",
            });
        });

        it("supprime l'action quand la note est vidée", async () => {
            const session = stubOwnedSession({});

            await resolver.updateReadingSession(
                { id: "s-1", note: "" },
                makeContext(owner),
            );

            expect(session.note).toBeNull();
            expect(actionDelete).toHaveBeenCalled();
        });

        it("renvoie 404 pour la session d'un autre", async () => {
            const find = jest
                .spyOn(ReadingSession, "findOne")
                .mockResolvedValue(null);

            await expect(
                resolver.updateReadingSession(
                    { id: "s-1", page: 5 },
                    makeContext(stranger),
                ),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(find.mock.calls[0][0]).toMatchObject({
                where: { userBook: { user: { id: "stranger" } } },
            });
        });
    });

    describe("deleteReadingSession", () => {
        it("supprime la session et son action sans toucher à l'XP", async () => {
            const session = makeSession();
            jest.spyOn(ReadingSession, "findOne").mockResolvedValue(session);

            await expect(
                resolver.deleteReadingSession("s-1", makeContext(owner)),
            ).resolves.toBe(true);

            expect(actionDelete).toHaveBeenCalled();
            expect(grantProgress).not.toHaveBeenCalled();
        });

        it("renvoie 404 pour la session d'un autre", async () => {
            const find = jest
                .spyOn(ReadingSession, "findOne")
                .mockResolvedValue(null);

            await expect(
                resolver.deleteReadingSession("s-1", makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(find.mock.calls[0][0]).toMatchObject({
                where: { userBook: { user: { id: "stranger" } } },
            });
        });
    });
});
