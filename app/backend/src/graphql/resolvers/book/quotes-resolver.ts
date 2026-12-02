import { Arg, Authorized, Ctx, ID, Mutation, Resolver } from "type-graphql";
import { Book } from "../../../database/entities/book/book";
import { Quote } from "../../../database/entities/book/quote";
import { QuoteLike } from "../../../database/entities/book/quote-like";
import { AppError } from "../../../middlewares/error-handler";
import { enforceRateLimit } from "../../../middlewares/rate-limiter";
import { grantXpService } from "../../../services/grind/grant-xp-service";
import {
    removeQuoteSharedAction,
    syncQuoteSharedAction,
} from "../../../services/quotes/quote-feed-action";
import { Context, UserActionType } from "../../../types/types";
import { isOwnerOrAdmin } from "../../../utils/authorizations";
import { requireUser } from "../../../utils/current-user";
import { xpKeys } from "../../../utils/xp-keys";
import { CreateQuoteInput } from "../../inputs/create/book/create-quote-input";
import { UpdateQuoteInput } from "../../inputs/update/book/update-quote-input";

/** Refuse une page au-delà du livre, quand son nombre de pages est connu. */
export function assertPageWithinBook(
    page: number | null | undefined,
    pageCount: number,
): void {
    if (page != null && pageCount > 0 && page > pageCount) {
        throw new AppError("Page beyond the book", 400, "BadRequestError");
    }
}

/** Texte nettoyé ; refuse une citation vide une fois les espaces retirés. */
function cleanText(text: string): string {
    const trimmed = text.trim();
    if (!trimmed) {
        throw new AppError("Quote text is empty", 400, "BadRequestError");
    }
    return trimmed;
}

@Resolver(() => Quote)
export class QuotesResolver {
    @Authorized()
    @Mutation(() => Quote)
    async addQuote(
        @Arg("input", () => CreateQuoteInput) input: CreateQuoteInput,
        @Ctx() context: Context,
    ): Promise<Quote> {
        const user = await requireUser(context);
        enforceRateLimit("addQuote", context.ip);

        const book = await Book.findOne({ where: { id: input.bookId } });
        if (!book) throw new AppError("Book not found", 404, "NotFoundError");

        const text = cleanText(input.text);
        assertPageWithinBook(input.page, book.pageCount);

        const quote = new Quote();
        quote.book = book;
        quote.user = user;
        quote.text = text;
        quote.page = input.page ?? null;
        quote.isPrivate = input.isPrivate ?? false;
        quote.hasSpoiler = input.hasSpoiler ?? false;
        await quote.save();

        await grantXpService(user, UserActionType.QUOTE_ADDED, {
            xpKey: xpKeys.book(book.id),
            targetId: book.id,
            metadata: { bookId: book.id, title: book.title },
        });
        await syncQuoteSharedAction(quote, user, book);
        return quote;
    }

    @Authorized()
    @Mutation(() => Quote)
    async updateQuote(
        @Arg("id", () => ID) id: string,
        @Arg("input", () => UpdateQuoteInput) input: UpdateQuoteInput,
        @Ctx() context: Context,
    ): Promise<Quote> {
        const user = await requireUser(context);
        const quote = await Quote.findOne({
            where: { id, user: { id: user.id } },
            relations: { book: true },
        });
        if (!quote) throw new AppError("Quote not found", 404, "NotFoundError");

        if (input.text !== undefined && input.text !== null) {
            quote.text = cleanText(input.text);
        }
        if (input.page !== undefined) {
            assertPageWithinBook(input.page, quote.book.pageCount);
            quote.page = input.page ?? null;
        }
        if (input.hasSpoiler != null) quote.hasSpoiler = input.hasSpoiler;

        const becomesPrivate = input.isPrivate === true && !quote.isPrivate;
        if (input.isPrivate != null) quote.isPrivate = input.isPrivate;
        await quote.save();

        // Le compteur d'une citation privée ne doit rien révéler ; l'XP déjà
        // reçue par l'auteur reste acquise.
        if (becomesPrivate) {
            await QuoteLike.delete({ quote: { id: quote.id } });
        }
        await syncQuoteSharedAction(quote, user, quote.book);
        return quote;
    }

    @Authorized()
    @Mutation(() => Boolean)
    async deleteQuote(
        @Arg("id", () => ID) id: string,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const user = await requireUser(context);
        const quote = await Quote.findOne({
            where: { id },
            relations: { user: true },
        });
        if (!quote) throw new AppError("Quote not found", 404, "NotFoundError");
        // Citation anonymisée (compte effacé) : seul l'admin peut la retirer.
        if (!isOwnerOrAdmin(quote.user?.id ?? "", user)) {
            throw new AppError("Forbidden", 403, "ForbiddenError");
        }

        await quote.remove();
        await removeQuoteSharedAction(id);
        return true;
    }
}
