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
import type { ReportReason, ReportTargetType } from "../../types/moderation";
import {
    canViewBookList,
    canViewQuote,
    canViewSessionNote,
} from "../../utils/visibility";

/** Ce que l'équipe lit d'un contenu signalé, dans la file de modération. */
export type ModerationDisplay = {
    /** Texte du contenu (spoiler compris), bio d'un profil, titre ou nom d'une fiche. */
    content: string | null;
    hasSpoiler: boolean;
    /** Livre concerné : critique, commentaire, citation, note, fiche livre. */
    book: Book | null;
    /** Fiche auteur signalée. */
    author: Author | null;
    bookList: BookList | null;
    /** Entrée de bibliothèque d'une note, pour le lien vers le carnet. */
    userBookId: string | null;
    moderationReason: ReportReason | null;
};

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
    display: ModerationDisplay;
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

/** Balise `||…||` d'un passage caché dans une critique ou un commentaire. */
const SPOILER_TAG = /\|\|[\s\S]+?\|\|/;

const display = (over: Partial<ModerationDisplay>): ModerationDisplay => ({
    content: null,
    hasSpoiler: false,
    book: null,
    author: null,
    bookList: null,
    userBookId: null,
    moderationReason: null,
    ...over,
});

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
export async function loadTarget(
    type: ReportTargetType,
    id: string,
): Promise<ModerationTarget | null> {
    switch (type) {
        case "REVIEW": {
            const review = await BookReview.findOne({
                where: { id },
                relations: { user: true, book: true },
            });
            if (!review) return null;
            const text = review.reviewText ?? null;
            return {
                owner: review.user ?? null,
                moderatedAt: review.moderatedAt,
                isHidden: !!review.moderatedAt,
                canView: always,
                setModeration: moderatedColumns(BookReview, id),
                display: display({
                    content: text,
                    hasSpoiler: !!text && SPOILER_TAG.test(text),
                    book: review.book,
                    moderationReason: review.moderationReason,
                }),
            };
        }
        case "REVIEW_COMMENT": {
            const comment = await BookReviewComment.findOne({
                where: { id },
                relations: { user: true, review: { book: true } },
            });
            if (!comment) return null;
            return {
                owner: comment.user ?? null,
                moderatedAt: comment.moderatedAt,
                isHidden: !!(comment.moderatedAt || comment.review.moderatedAt),
                canView: always,
                setModeration: moderatedColumns(BookReviewComment, id),
                display: display({
                    content: comment.content,
                    hasSpoiler: SPOILER_TAG.test(comment.content),
                    book: comment.review.book,
                    moderationReason: comment.moderationReason,
                }),
            };
        }
        case "QUOTE": {
            const quote = await Quote.findOne({
                where: { id },
                relations: { user: true, book: true },
            });
            if (!quote) return null;
            return {
                owner: quote.user,
                moderatedAt: quote.moderatedAt,
                isHidden: !!quote.moderatedAt,
                canView: (viewer) => canViewQuote(viewer, quote),
                setModeration: moderatedColumns(Quote, id),
                display: display({
                    content: quote.text,
                    hasSpoiler: quote.hasSpoiler,
                    book: quote.book,
                    moderationReason: quote.moderationReason,
                }),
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
                display: display({
                    content: list.description,
                    bookList: list,
                    moderationReason: list.moderationReason,
                }),
            };
        }
        case "READING_NOTE": {
            const session = await ReadingSession.findOne({
                where: { id },
                relations: { userBook: { user: true, book: true } },
            });
            if (!session?.note) return null;
            const owner = session.userBook.user;
            return {
                owner,
                moderatedAt: session.moderatedAt,
                isHidden: !!session.moderatedAt,
                canView: (viewer) => canViewSessionNote(viewer, owner, session),
                setModeration: moderatedColumns(ReadingSession, id),
                display: display({
                    content: session.note,
                    book: session.userBook.book,
                    userBookId: session.userBook.id,
                    moderationReason: session.moderationReason,
                }),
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
                display: display({
                    content: user.bio ?? null,
                    moderationReason: user.profileModerationReason,
                }),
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
                display: display({ content: book.title, book }),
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
                display: display({
                    content: `${author.firstname} ${author.lastname}`.trim(),
                    author,
                }),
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
