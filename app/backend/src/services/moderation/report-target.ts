import { Author } from "../../database/entities/author/author";
import { Book } from "../../database/entities/book/book";
import { BookList } from "../../database/entities/book/book-list";
import { BookReview } from "../../database/entities/book/bookReview";
import { BookReviewComment } from "../../database/entities/book/bookReviewComment";
import { Quote } from "../../database/entities/book/quote";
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
export type ReportTarget = {
    /** Auteur du contenu (null : contenu anonymisé, fiche sans auteur). */
    owner: User | null;
};

const notFound = () => new AppError("Content not found", 404, "NotFoundError");

/**
 * Charge la cible d'un signalement telle que le lecteur la voit : un contenu
 * invisible pour lui (privé, note non partagée, déjà masqué) renvoie
 * NOT_FOUND, comme sa lecture. Signaler ne révèle donc rien.
 */
export async function findReportTarget(
    type: ReportTargetType,
    id: string,
    viewer: User,
): Promise<ReportTarget> {
    const target = await loadVisibleTarget(type, id, viewer);
    if (!target) throw notFound();
    return target;
}

async function loadVisibleTarget(
    type: ReportTargetType,
    id: string,
    viewer: User,
): Promise<ReportTarget | null> {
    switch (type) {
        case "REVIEW": {
            const review = await BookReview.findOne({
                where: { id },
                relations: { user: true },
            });
            if (!review || review.moderatedAt) return null;
            return { owner: review.user ?? null };
        }
        case "REVIEW_COMMENT": {
            const comment = await BookReviewComment.findOne({
                where: { id },
                relations: { user: true, review: true },
            });
            if (!comment || comment.moderatedAt || comment.review.moderatedAt) {
                return null;
            }
            return { owner: comment.user ?? null };
        }
        case "QUOTE": {
            const quote = await Quote.findOne({
                where: { id },
                relations: { user: true },
            });
            if (!quote || quote.moderatedAt || !canViewQuote(viewer, quote)) {
                return null;
            }
            return { owner: quote.user };
        }
        case "BOOK_LIST": {
            const list = await BookList.findOne({
                where: { id },
                relations: { user: true },
            });
            if (!list || list.moderatedAt || !canViewBookList(viewer, list)) {
                return null;
            }
            return { owner: list.user };
        }
        case "READING_NOTE": {
            const session = await ReadingSession.findOne({
                where: { id },
                relations: { userBook: { user: true } },
            });
            if (!session?.note || session.moderatedAt) return null;
            const owner = session.userBook.user;
            if (!canViewSessionNote(viewer, owner, session)) return null;
            return { owner };
        }
        case "PROFILE": {
            const user = await User.findOne({ where: { id } });
            return user ? { owner: user } : null;
        }
        case "BOOK": {
            const book = await Book.findOne({
                where: { id },
                relations: { user: true },
            });
            return book ? { owner: book.user ?? null } : null;
        }
        case "AUTHOR": {
            const author = await Author.findOne({
                where: { id },
                relations: { user: true },
            });
            return author ? { owner: author.user ?? null } : null;
        }
    }
}
