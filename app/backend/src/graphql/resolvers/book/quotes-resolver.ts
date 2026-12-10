import {
    Arg,
    Authorized,
    Ctx,
    Field,
    FieldResolver,
    ID,
    Int,
    Mutation,
    ObjectType,
    Query,
    registerEnumType,
    Resolver,
    Root,
} from "type-graphql";
import { Book } from "../../../database/entities/book/book";
import { Quote } from "../../../database/entities/book/quote";
import { QuoteLike } from "../../../database/entities/book/quote-like";
import { LIKE_COUNT_SQL } from "../../../services/quotes/like-count-sql";
import { AppError } from "../../../middlewares/error-handler";
import { enforceRateLimit } from "../../../middlewares/rate-limiter";
import { grantXpService } from "../../../services/grind/grant-xp-service";
import {
    removeQuoteSharedAction,
    syncQuoteSharedAction,
} from "../../../services/quotes/quote-feed-action";
import { Context, UserActionType } from "../../../types/types";
import { isOwnerOrAdmin } from "../../../utils/authorizations";
import { getCurrentUser, requireUser } from "../../../utils/current-user";
import {
    andWhereVisible,
    canViewQuote,
    moderationVisibility,
    quoteVisibility,
} from "../../../utils/visibility";
import { clampPagination, MAX_PAGE_SIZE } from "../../../utils/pagination";
import { QuotesResult } from "../../../database/filteredResults/books/quotes-result";
import { SelectQueryBuilder } from "typeorm";
import { User } from "../../../database/entities/user/user";
import { ActionXPMap } from "../../../utils/actionsXpMap";
import { xpKeys } from "../../../utils/xp-keys";
import { CreateQuoteInput } from "../../inputs/create/book/create-quote-input";
import { UpdateQuoteInput } from "../../inputs/update/book/update-quote-input";

export enum QuoteSort {
    LIKES = "LIKES",
    RECENT = "RECENT",
}

registerEnumType(QuoteSort, {
    name: "QuoteSort",
    description: "Tri des citations : plus aimées ou plus récentes",
});

/** Code PostgreSQL d'une violation de contrainte unique. */
const UNIQUE_VIOLATION = "23505";

@ObjectType()
export class QuoteLikeResult {
    @Field(() => Int)
    likeCount!: number;

    @Field()
    likedByMe!: boolean;
}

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

        const granted = await grantXpService(user, UserActionType.QUOTE_ADDED, {
            xpKey: xpKeys.book(book.id),
            targetId: book.id,
            metadata: { bookId: book.id, title: book.title },
        });
        quote.xpGained = granted ? ActionXPMap[UserActionType.QUOTE_ADDED] : 0;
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

        if (input.isPrivate != null) quote.isPrivate = input.isPrivate;
        await quote.save();

        // Le compteur d'une citation privée ne doit rien révéler ; l'XP déjà
        // reçue par l'auteur reste acquise. Fait à chaque modification d'une
        // citation privée (et pas seulement au passage en privé) : après un
        // échec entre ces écritures, un nouvel essai répare l'état.
        if (quote.isPrivate) {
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
        // Une citation privée d'un autre n'existe pas pour le visiteur : 404,
        // pas 403, pour ne pas confirmer qu'il y a quelque chose derrière l'id.
        if (!quote || !canViewQuote(user, quote)) {
            throw new AppError("Quote not found", 404, "NotFoundError");
        }
        // Citation anonymisée (compte effacé) : seul l'admin peut la retirer.
        if (!isOwnerOrAdmin(quote.user?.id ?? "", user)) {
            throw new AppError("Forbidden", 403, "ForbiddenError");
        }

        await quote.remove();
        await removeQuoteSharedAction(id);
        return true;
    }

    @Authorized()
    @Mutation(() => QuoteLikeResult)
    async toggleQuoteLike(
        @Arg("quoteId", () => ID) quoteId: string,
        @Ctx() context: Context,
    ): Promise<QuoteLikeResult> {
        const user = await requireUser(context);
        enforceRateLimit("quoteLike", context.ip);

        const quote = await Quote.findOne({
            where: { id: quoteId },
            relations: { user: true },
        });
        // Une citation privée ou masquée ne se like pas, même par l'équipe :
        // ses likes réapparaîtraient si elle redevenait visible.
        if (!quote || quote.isPrivate || quote.moderatedAt) {
            throw new AppError("Quote not found", 404, "NotFoundError");
        }
        if (quote.user?.id === user.id) {
            throw new AppError(
                "You cannot like your own quote",
                403,
                "ForbiddenError",
            );
        }

        const existing = await QuoteLike.findOne({
            where: { user: { id: user.id }, quote: { id: quote.id } },
        });
        let likedByMe: boolean;
        if (existing) {
            await existing.remove();
            likedByMe = false;
        } else {
            const like = new QuoteLike();
            like.user = user;
            like.quote = quote;
            try {
                await like.save();
            } catch (error) {
                // Double clic : l'autre requête a déjà enregistré le like
                // (contrainte unique). Idempotent ; l'XP est dédupliquée par
                // sa clé, la réaccorder plus bas ne donne rien.
                if ((error as { code?: string })?.code !== UNIQUE_VIOLATION) {
                    throw error;
                }
            }
            likedByMe = true;
            // Une fois par lecteur : liker, retirer puis reliker ne redonne rien.
            if (quote.user) {
                await grantXpService(
                    quote.user,
                    UserActionType.QUOTE_LIKE_RECEIVED,
                    {
                        xpKey: xpKeys.quoteLike(quote.id, user.id),
                        targetId: quote.id,
                    },
                );
            }
        }

        const likeCount = await QuoteLike.count({
            where: { quote: { id: quote.id } },
        });
        return { likeCount, likedByMe };
    }

    @FieldResolver(() => Int)
    likeCount(@Root() quote: Quote, @Ctx() context: Context): Promise<number> {
        return context.loaders.quoteLikeCount.load(quote.id);
    }

    @FieldResolver(() => Boolean)
    likedByMe(@Root() quote: Quote, @Ctx() context: Context): Promise<boolean> {
        return context.loaders.quoteLikedByMe.load(quote.id);
    }

    @FieldResolver(() => Boolean)
    async isMine(
        @Root() quote: Quote,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const viewer = await getCurrentUser(context);
        return !!viewer && viewer.id === (await this.authorOf(quote))?.id;
    }

    /** Auteur de la saisie ; null si le compte a été effacé. */
    @FieldResolver(() => User, { nullable: true })
    author(@Root() quote: Quote): Promise<User | null> {
        return this.authorOf(quote);
    }

    @FieldResolver(() => Book)
    async book(@Root() quote: Quote): Promise<Book> {
        if (quote.book) return quote.book;
        const loaded = await Quote.findOne({
            where: { id: quote.id },
            relations: { book: true },
        });
        if (!loaded)
            throw new AppError("Quote not found", 404, "NotFoundError");
        return loaded.book;
    }

    private async authorOf(quote: Quote): Promise<User | null> {
        if (quote.user !== undefined) return quote.user;
        const loaded = await Quote.findOne({
            where: { id: quote.id },
            relations: { user: true },
        });
        quote.user = loaded?.user ?? null;
        return quote.user;
    }

    @Query(() => QuotesResult)
    async bookQuotes(
        @Arg("bookId", () => ID) bookId: string,
        @Arg("sort", () => QuoteSort, { defaultValue: QuoteSort.LIKES })
        sort: QuoteSort,
        @Arg("page", () => Int, { defaultValue: 1 }) page: number,
        @Arg("limit", () => Int, { defaultValue: 10 }) limit: number,
        @Ctx() context: Context,
    ): Promise<QuotesResult> {
        const viewer = await getCurrentUser(context);
        const qb = this.visibleQuotes(viewer).andWhere(
            "quote.bookId = :bookId",
            {
                bookId,
            },
        );
        if (sort === QuoteSort.LIKES) {
            qb.orderBy(LIKE_COUNT_SQL, "DESC").addOrderBy(
                "quote.createdAt",
                "DESC",
            );
        } else {
            qb.orderBy("quote.createdAt", "DESC");
        }
        qb.addOrderBy("quote.id", "ASC");
        return this.paginate(qb, page, limit);
    }

    @Query(() => QuotesResult)
    async userQuotes(
        @Arg("userId", () => ID) userId: string,
        @Arg("page", () => Int, { defaultValue: 1 }) page: number,
        @Arg("limit", () => Int, { defaultValue: 10 }) limit: number,
        @Ctx() context: Context,
    ): Promise<QuotesResult> {
        const viewer = await getCurrentUser(context);
        const qb = this.visibleQuotes(viewer)
            .andWhere("quote.userId = :userId", { userId })
            .orderBy("quote.createdAt", "DESC")
            .addOrderBy("quote.id", "ASC");
        return this.paginate(qb, page, limit);
    }

    /** Citations du lecteur pour un livre, privées comprises (« Ma lecture »). */
    @Authorized()
    @Query(() => [Quote])
    async myBookQuotes(
        @Arg("bookId", () => ID) bookId: string,
        @Ctx() context: Context,
    ): Promise<Quote[]> {
        const user = await requireUser(context);
        return Quote.find({
            where: { book: { id: bookId }, user: { id: user.id } },
            relations: { book: true, user: true },
            order: { createdAt: "DESC", id: "ASC" },
            take: MAX_PAGE_SIZE,
        });
    }

    private visibleQuotes(viewer: User | null): SelectQueryBuilder<Quote> {
        const qb = Quote.createQueryBuilder("quote")
            .leftJoinAndSelect("quote.user", "user")
            .leftJoinAndSelect("quote.book", "book");
        return andWhereVisible(
            qb,
            quoteVisibility(viewer, "quote"),
            moderationVisibility(viewer, "quote"),
        );
    }

    /** offset/limit (et non skip/take) : jointures ManyToOne seulement. */
    private async paginate(
        qb: SelectQueryBuilder<Quote>,
        page: number,
        limit: number,
    ): Promise<QuotesResult> {
        ({ page, limit } = clampPagination(page, limit));
        const [items, total] = await qb
            .offset((page - 1) * limit)
            .limit(limit)
            .getManyAndCount();
        return { items, total };
    }
}
