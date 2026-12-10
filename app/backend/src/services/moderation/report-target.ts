import { EntityManager, EntityTarget, ObjectLiteral } from "typeorm";
import { Author } from "../../database/entities/author/author";
import { Book } from "../../database/entities/book/book";
import { BookList } from "../../database/entities/book/book-list";
import { BookReview } from "../../database/entities/book/bookReview";
import { BookReviewComment } from "../../database/entities/book/bookReviewComment";
import { Quote } from "../../database/entities/book/quote";
import { ModerationState } from "../../database/entities/moderation/moderation-columns";
import { ReadingSession } from "../../database/entities/user/reading-session";
import { User } from "../../database/entities/user/user";
import { AppError } from "../../middlewares/error-handler";
import type { ReportTargetType } from "../../types/moderation";
import {
    canViewBookList,
    canViewQuote,
    canViewSessionNote,
} from "../../utils/visibility";

/** Cible d'un signalement, réduite à ce que la modération en retient. */
export type ModerationTarget = {
    /** Auteur du contenu (null : contenu anonymisé, fiche sans auteur). */
    owner: User | null;
    /** Masquage du contenu lui-même (null : visible, ou fiche du catalogue). */
    moderatedAt: Date | null;
    /** Masqué, lui ou le contenu qui le porte (commentaire d'une critique masquée). */
    isHidden: boolean;
    /** Règles de lecture hors masquage (privé, note non partagée…). */
    canView: (viewer: User) => boolean;
    /**
     * Pose ou lève le masquage (`null`). Absent pour une fiche du catalogue,
     * qui se corrige au lieu de se masquer.
     */
    setModeration?: (
        manager: EntityManager,
        state: ModerationState,
    ) => Promise<void>;
};

const notFound = () => new AppError("Content not found", 404, "NotFoundError");

const always = () => true;

/** Masquage d'un contenu porté par ses colonnes `moderatedAt` / `moderationReason`. */
function moderatedColumns(
    entity: EntityTarget<ObjectLiteral>,
    id: string,
): ModerationTarget["setModeration"] {
    return async (manager, state) => {
        await manager.update(entity, { id }, state);
    };
}

/** Charge la cible, quel que soit son état ; null si elle n'existe pas. */
async function loadTarget(
    type: ReportTargetType,
    id: string,
): Promise<ModerationTarget | null> {
    switch (type) {
        case "REVIEW": {
            const review = await BookReview.findOne({
                where: { id },
                relations: { user: true },
            });
            if (!review) return null;
            return {
                owner: review.user ?? null,
                moderatedAt: review.moderatedAt,
                isHidden: !!review.moderatedAt,
                canView: always,
                setModeration: moderatedColumns(BookReview, id),
            };
        }
        case "REVIEW_COMMENT": {
            const comment = await BookReviewComment.findOne({
                where: { id },
                relations: { user: true, review: true },
            });
            if (!comment) return null;
            return {
                owner: comment.user ?? null,
                moderatedAt: comment.moderatedAt,
                isHidden: !!(comment.moderatedAt || comment.review.moderatedAt),
                canView: always,
                setModeration: moderatedColumns(BookReviewComment, id),
            };
        }
        case "QUOTE": {
            const quote = await Quote.findOne({
                where: { id },
                relations: { user: true },
            });
            if (!quote) return null;
            return {
                owner: quote.user,
                moderatedAt: quote.moderatedAt,
                isHidden: !!quote.moderatedAt,
                canView: (viewer) => canViewQuote(viewer, quote),
                setModeration: moderatedColumns(Quote, id),
            };
        }
        case "BOOK_LIST": {
            const list = await BookList.findOne({
                where: { id },
                relations: { user: true },
            });
            if (!list) return null;
            return {
                owner: list.user,
                moderatedAt: list.moderatedAt,
                isHidden: !!list.moderatedAt,
                canView: (viewer) => canViewBookList(viewer, list),
                setModeration: moderatedColumns(BookList, id),
            };
        }
        case "READING_NOTE": {
            const session = await ReadingSession.findOne({
                where: { id },
                relations: { userBook: { user: true } },
            });
            if (!session?.note) return null;
            const owner = session.userBook.user;
            return {
                owner,
                moderatedAt: session.moderatedAt,
                isHidden: !!session.moderatedAt,
                canView: (viewer) => canViewSessionNote(viewer, owner, session),
                setModeration: moderatedColumns(ReadingSession, id),
            };
        }
        case "PROFILE": {
            const user = await User.findOne({ where: { id } });
            if (!user) return null;
            return {
                owner: user,
                moderatedAt: user.profileModeratedAt,
                isHidden: !!user.profileModeratedAt,
                canView: always,
                setModeration: async (manager, state) => {
                    await manager.update(
                        User,
                        { id },
                        {
                            profileModeratedAt: state.moderatedAt,
                            profileModerationReason: state.moderationReason,
                        },
                    );
                },
            };
        }
        case "BOOK": {
            const book = await Book.findOne({
                where: { id },
                relations: { user: true },
            });
            if (!book) return null;
            return {
                owner: book.user ?? null,
                moderatedAt: null,
                isHidden: false,
                canView: always,
            };
        }
        case "AUTHOR": {
            const author = await Author.findOne({
                where: { id },
                relations: { user: true },
            });
            if (!author) return null;
            return {
                owner: author.user ?? null,
                moderatedAt: null,
                isHidden: false,
                canView: always,
            };
        }
    }
}

/**
 * Charge la cible d'un signalement telle que le lecteur la voit : un contenu
 * invisible pour lui (privé, note non partagée, déjà masqué) renvoie
 * NOT_FOUND, comme sa lecture. Signaler ne révèle donc rien.
 */
export async function findReportTarget(
    type: ReportTargetType,
    id: string,
    viewer: User,
): Promise<ModerationTarget> {
    const target = await loadTarget(type, id);
    if (!target || target.isHidden || !target.canView(viewer)) {
        throw notFound();
    }
    return target;
}

/** Charge la cible d'une décision de modération, quel que soit son état. */
export async function findModerationTarget(
    type: ReportTargetType,
    id: string,
): Promise<ModerationTarget> {
    const target = await loadTarget(type, id);
    if (!target) throw notFound();
    return target;
}
