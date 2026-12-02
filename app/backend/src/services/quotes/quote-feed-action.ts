import { In } from "typeorm";
import { Book } from "../../database/entities/book/book";
import { Quote } from "../../database/entities/book/quote";
import { User } from "../../database/entities/user/user";
import { UserActions } from "../../database/entities/user/user-actions";
import { UserActionType } from "../../types/types";

const sharedActionWhere = (quoteId: string) => ({
    type: UserActionType.QUOTE_SHARED,
    targetId: quoteId,
});

/**
 * Aligne le fil sur la citation : une action `QUOTE_SHARED` (0 XP) existe si
 * et seulement si la citation est publique. Elle porte le texte (public) pour
 * l'affichage du fil, réécrit à chaque modification.
 */
export async function syncQuoteSharedAction(
    quote: Pick<Quote, "id" | "text" | "page" | "isPrivate" | "hasSpoiler">,
    user: User,
    book: Pick<Book, "id" | "title">,
): Promise<void> {
    const where = sharedActionWhere(quote.id);
    if (quote.isPrivate) {
        await UserActions.delete(where);
        return;
    }

    const action = (await UserActions.findOne({ where })) ?? new UserActions();
    action.user = user;
    action.type = UserActionType.QUOTE_SHARED;
    action.xp = 0;
    action.targetId = quote.id;
    action.metadata = JSON.stringify({
        bookId: book.id,
        title: book.title,
        page: quote.page,
        text: quote.text,
        hasSpoiler: quote.hasSpoiler,
    });
    await action.save();
}

/** Retire du fil l'action d'une citation supprimée. */
export async function removeQuoteSharedAction(quoteId: string): Promise<void> {
    await UserActions.delete(sharedActionWhere(quoteId));
}

/**
 * Retire du fil les actions des citations d'un livre, avant sa suppression
 * (les citations partent en cascade, leurs actions resteraient orphelines).
 */
export async function removeBookQuoteActions(bookId: string): Promise<void> {
    const quotes = await Quote.find({
        where: { book: { id: bookId } },
        select: { id: true },
    });
    if (quotes.length === 0) return;
    await UserActions.delete({
        type: UserActionType.QUOTE_SHARED,
        targetId: In(quotes.map((quote) => quote.id)),
    });
}
