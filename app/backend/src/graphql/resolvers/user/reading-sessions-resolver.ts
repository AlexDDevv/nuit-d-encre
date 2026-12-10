import {
    Arg,
    Authorized,
    Ctx,
    ID,
    Mutation,
    Query,
    Resolver,
} from "type-graphql";
import { FindOptionsWhere, LessThan, LessThanOrEqual } from "typeorm";
import { AppError } from "../../../middlewares/error-handler";
import { Context, ReadingStatus } from "../../../types/types";
import { ReadingSession } from "../../../database/entities/user/reading-session";
import { UserBook } from "../../../database/entities/user/user-book";
import { UserActions } from "../../../database/entities/user/user-actions";
import { UserActionType } from "../../../types/types";
import { AddReadingSessionInput } from "../../inputs/create/user/add-reading-session-input";
import { UpdateReadingSessionInput } from "../../inputs/update/user/update-reading-session-input";
import { ReadingSessionsInput } from "../../queries/user/reading-sessions-input";
import { requireUser } from "../../../utils/current-user";
import { assertNotInFuture, parisToday } from "../../../utils/paris-date";
import { clampPagination } from "../../../utils/pagination";
import { canViewLibrary, canViewSessionNote } from "../../../utils/visibility";
import { grantReadingProgressXp } from "../../../services/reading/reading-xp-service";
import { syncSharedNoteAction } from "../../../services/reading/shared-note-action";
import { READING_PAGE_MAX } from "../../inputs/create/user/add-reading-session-input";

const FUTURE_MESSAGE = "Le jour de lecture ne peut pas être dans le futur";

/** Page maximale d'une lecture : le nombre de pages du livre, sinon 10 000. */
function assertPageWithinBook(page: number, pageCount: number) {
    const max = pageCount > 0 ? pageCount : READING_PAGE_MAX;
    if (page > max) {
        throw new AppError(
            `La page ne peut pas dépasser ${max}`,
            400,
            "BadRequestError",
        );
    }
}

/**
 * Page de la séance précédente de la même lecture : la plus récente
 * (`readOn`, `createdAt`) antérieure à la position donnée, 0 à défaut.
 * Sans `before`, toutes les séances du jour comptent (nouvelle séance).
 */
async function previousPage(
    userBookId: string,
    readingNumber: number,
    readOn: string,
    before?: { createdAt: Date },
): Promise<number> {
    const base: FindOptionsWhere<ReadingSession> = {
        userBook: { id: userBookId },
        readingNumber,
    };
    const where = before
        ? [
              { ...base, readOn: LessThan(readOn) },
              { ...base, readOn, createdAt: LessThan(before.createdAt) },
          ]
        : { ...base, readOn: LessThanOrEqual(readOn) };
    const previous = await ReadingSession.findOne({
        where,
        order: { readOn: "DESC", createdAt: "DESC" },
    });
    return previous?.page ?? 0;
}

/**
 * ReadingSessions Resolver
 * @description
 * Carnet de lecture : séances (page, jour, note) d'une entrée de bibliothèque.
 */
@Resolver(ReadingSession)
export class ReadingSessionsResolver {
    @Authorized()
    @Mutation(() => ReadingSession)
    async addReadingSession(
        @Arg("data", () => AddReadingSessionInput)
        data: AddReadingSessionInput,
        @Ctx() context: Context,
    ): Promise<ReadingSession> {
        const user = await requireUser(context);
        const readOn = data.readOn ?? parisToday();
        assertNotInFuture(readOn, FUTURE_MESSAGE);

        const userBook = await UserBook.findOne({
            where: { id: data.userBookId, user: { id: user.id } },
            relations: { book: true },
        });
        if (!userBook) {
            throw new AppError("User book not found", 404, "NotFoundError");
        }
        assertPageWithinBook(data.page, userBook.book.pageCount);

        if (
            [
                ReadingStatus.TO_READ,
                ReadingStatus.PAUSED,
                ReadingStatus.ABANDONED,
            ].includes(userBook.status)
        ) {
            userBook.status = ReadingStatus.READING;
            userBook.startedAt ??= readOn;
            await userBook.save();
        }

        const progressed =
            data.page >
            (await previousPage(userBook.id, userBook.readingNumber, readOn));

        const session = new ReadingSession();
        session.userBook = userBook;
        session.readingNumber = userBook.readingNumber;
        session.page = data.page;
        session.readOn = readOn;
        session.note = data.note?.trim() || null;
        session.isShared = data.isShared ?? false;
        await session.save();

        session.reward = await grantReadingProgressXp(user, readOn, progressed);
        await syncSharedNoteAction(session, user, userBook.book, userBook.id);

        return session;
    }

    @Authorized()
    @Mutation(() => ReadingSession)
    async updateReadingSession(
        @Arg("data", () => UpdateReadingSessionInput)
        data: UpdateReadingSessionInput,
        @Ctx() context: Context,
    ): Promise<ReadingSession> {
        const user = await requireUser(context);
        assertNotInFuture(data.readOn, FUTURE_MESSAGE);

        const session = await ReadingSession.findOne({
            where: { id: data.id, userBook: { user: { id: user.id } } },
            relations: { userBook: { book: true } },
        });
        if (!session) {
            throw new AppError(
                "Reading session not found",
                404,
                "NotFoundError",
            );
        }
        const { book } = session.userBook;

        if (data.page != null) {
            assertPageWithinBook(data.page, book.pageCount);
            session.page = data.page;
        }
        if (data.readOn != null) session.readOn = data.readOn;
        if (data.note !== undefined) session.note = data.note?.trim() || null;
        if (data.isShared != null) session.isShared = data.isShared;
        await session.save();

        const progressed =
            session.page >
            (await previousPage(
                session.userBook.id,
                session.readingNumber,
                session.readOn,
                session,
            ));
        session.reward = await grantReadingProgressXp(
            user,
            session.readOn,
            progressed,
        );
        await syncSharedNoteAction(session, user, book, session.userBook.id);

        return session;
    }

    /** Supprime la séance et son action de fil ; l'XP déjà gagnée est conservée. */
    @Authorized()
    @Mutation(() => Boolean)
    async deleteReadingSession(
        @Arg("id", () => ID) id: string,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const user = await requireUser(context);

        const session = await ReadingSession.findOne({
            where: { id, userBook: { user: { id: user.id } } },
        });
        if (!session) {
            throw new AppError(
                "Reading session not found",
                404,
                "NotFoundError",
            );
        }

        await UserActions.delete({
            type: UserActionType.READING_NOTE_SHARED,
            targetId: session.id,
        });
        await session.remove();
        return true;
    }

    /**
     * Séances d'une entrée de bibliothèque. Le propriétaire et l'admin voient
     * tout ; un tiers n'y a accès que si la bibliothèque est partagée, et ne
     * lit que les notes partagées.
     */
    @Authorized()
    @Query(() => [ReadingSession])
    async readingSessions(
        @Arg("filters", () => ReadingSessionsInput)
        filters: ReadingSessionsInput,
        @Ctx() context: Context,
    ): Promise<ReadingSession[]> {
        const viewer = await requireUser(context);

        const userBook = await UserBook.findOne({
            where: { id: filters.userBookId },
            relations: { user: true },
        });
        if (!userBook) {
            throw new AppError("User book not found", 404, "NotFoundError");
        }
        const owner = userBook.user;
        if (!canViewLibrary(viewer, owner)) {
            throw new AppError(
                "Cette bibliothèque est privée",
                403,
                "ForbiddenError",
            );
        }

        const { page, limit } = clampPagination(
            filters.page ?? 1,
            filters.limit ?? 50,
        );
        const sessions = await ReadingSession.find({
            where: { userBook: { id: userBook.id } },
            order: { readingNumber: "DESC", readOn: "DESC", createdAt: "DESC" },
            skip: (page - 1) * limit,
            take: limit,
        });

        for (const session of sessions) {
            if (!canViewSessionNote(viewer, owner, session)) {
                session.note = null;
                session.moderationReason = null;
            }
        }
        return sessions;
    }
}
