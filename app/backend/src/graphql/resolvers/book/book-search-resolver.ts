import {
    Arg,
    Authorized,
    Ctx,
    ID,
    Int,
    Mutation,
    Query,
    Resolver,
} from "type-graphql";
import { In } from "typeorm";
import { Book } from "../../../database/entities/book/book";
import { BookReview } from "../../../database/entities/book/bookReview";
import { notModerated } from "../../../utils/visibility";
import { UserBook } from "../../../database/entities/user/user-book";
import { Category } from "../../../database/entities/category/category";
import {
    BookSearchPage,
    BookSearchResult,
} from "../../types/book-search-result";
import { clampPagination } from "../../../utils/pagination";
import { getCurrentUser } from "../../../utils/current-user";
import { OpenLibraryService } from "../../../services/books/open-library.service";
import { GoogleBooksService } from "../../../services/books/google-books.service";
import { CloudinaryService } from "../../../services/cloudinary.service";
import { AppError } from "../../../middlewares/error-handler";
import { Context, UserActionType } from "../../../types/types";
import { grantXpService } from "../../../services/grind/grant-xp-service";
import { xpKeys } from "../../../utils/xp-keys";
import { normalizeIsbn13 } from "../../../utils/isbn";
import {
    getOrCreateAuthorByFullName,
    parseFullName,
} from "../../../utils/author-factory";
import { Author } from "../../../database/entities/author/author";
import { enforceRateLimit } from "../../../middlewares/rate-limiter";
import {
    allowExternalBookSearch,
    excludeKnownBooks,
    ExternalBookSearch,
    isbnAwareSource,
} from "../../../services/books/external-book-search";
import {
    andWhereSearchMatches,
    likePattern,
} from "../../../utils/search-terms";
import { requireUser } from "../../../utils/current-user";
import { isOwnerOrAdmin } from "../../../utils/authorizations";
import { mergeIsbnLookup } from "../../../services/books/isbn-lookup";
import { guessCategory } from "../../../services/books/guess-category";
import { importAuthorName } from "../../../services/books/import-author";
import {
    FALLBACK_CATEGORY_NAME,
    IMPORTED_SUMMARY_PLACEHOLDER,
    isImportedBookIncomplete,
} from "../../../services/books/imported-book";

const DB_PAGE_SIZE = 24;
/** Au-delà, l'offset coûte cher pour une page que personne ne lira. */
const MAX_DB_PAGE = 20;
/** Livres en base comparés aux résultats externes pour écarter les doublons. */
const KNOWN_BOOKS_LIMIT = 200;

const olService = new OpenLibraryService();
const gbService = new GoogleBooksService();

/** Partagé entre les requêtes : le cache sert à tous les visiteurs. */
const externalBookSearch = new ExternalBookSearch({
    sources: [isbnAwareSource(olService), isbnAwareSource(gbService)],
    allow: allowExternalBookSearch,
});

/** Requête validée et nettoyée, ou `null` si trop courte pour chercher. */
function validSearchQuery(query: string): string | null {
    const trimmed = query.trim();
    if (trimmed.length < 3) return null;
    if (trimmed.length > 200) {
        throw new AppError(
            "Recherche trop longue (200 caractères max)",
            400,
            "ValidationError",
        );
    }
    return trimmed;
}

/**
 * Livres de la base correspondant à la recherche : chaque mot doit
 * apparaître dans le titre, l'auteur ou l'ISBN ; tri par pertinence (titre
 * exact, titre qui commence par la requête, nom complet de l'auteur) puis
 * par titre.
 */
function matchingBooksQuery(trimmed: string) {
    const qb = Book.createQueryBuilder("book")
        .select([
            "book.id",
            "book.title",
            "book.isbn13",
            "book.publishedYear",
            "book.publisher",
            "book.language",
            "book.coverUrl",
            "book.format",
            "book.isImported",
            // Pour isIncomplete (règle partagée avec la fiche et l'XP).
            "book.summary",
            "book.pageCount",
        ])
        .leftJoin("book.author", "author")
        .addSelect(["author.id", "author.firstname", "author.lastname"])
        .leftJoin("book.category", "category")
        .addSelect(["category.name"])
        .addSelect(
            `CASE
                WHEN unaccent(book.title) ILIKE unaccent(:exact) THEN 0
                WHEN unaccent(book.title) ILIKE unaccent(:prefix) THEN 1
                WHEN unaccent(author.firstname || ' ' || author.lastname) ILIKE unaccent(:contains) THEN 2
                ELSE 3
            END`,
            "search_rank",
        )
        .setParameters({
            exact: likePattern(trimmed, "prefix").slice(0, -1),
            prefix: likePattern(trimmed, "prefix"),
            contains: likePattern(trimmed, "contains"),
        });
    andWhereSearchMatches(qb, trimmed, {
        text: ["book.title", "author.firstname", "author.lastname"],
        isbn: "book.isbn13",
    });
    // À rang égal, les correspondances les plus proches de la requête
    // entière d'abord (utile pour les résultats trouvés à une faute près).
    return qb
        .addSelect(
            `word_similarity(immutable_unaccent(lower(:whole)), immutable_unaccent(lower(book.title || ' ' || author.firstname || ' ' || author.lastname)))`,
            "search_similarity",
        )
        .setParameter("whole", trimmed)
        .orderBy("search_rank", "ASC")
        .addOrderBy("search_similarity", "DESC")
        .addOrderBy("book.title", "ASC")
        .addOrderBy("book.id", "ASC");
}

function authorName(book: Book): string {
    return `${book.author.firstname} ${book.author.lastname}`.trim();
}

@Resolver()
export class BookSearchResolver {
    private olService = olService;
    private gbService = gbService;
    private cloudinaryService = new CloudinaryService();

    /**
     * Recherche dans la base, paginée (« Voir plus »). Les catalogues
     * externes passent par `searchExternalBooks`, plus lente, pour que ces
     * résultats s'affichent sans l'attendre.
     */
    @Query(() => BookSearchPage)
    async searchBooks(
        @Arg("query") query: string,
        @Arg("page", () => Int, { defaultValue: 1 }) rawPage: number,
        @Ctx() context: Context,
    ): Promise<BookSearchPage> {
        const trimmed = validSearchQuery(query);
        if (!trimmed) return { results: [], totalCount: 0, hasMore: false };

        const page = Math.min(
            MAX_DB_PAGE,
            clampPagination(rawPage, DB_PAGE_SIZE).page,
        );
        const [dbBooks, totalCount] = await matchingBooksQuery(trimmed)
            .offset((page - 1) * DB_PAGE_SIZE)
            .limit(DB_PAGE_SIZE)
            .getManyAndCount();

        // Agrégats note + appartenance bibliothèque pour enrichir les cartes
        // internes (harmonisées avec l'accueil), en requêtes groupées (pas de N+1).
        const bookIds = dbBooks.map((b) => b.id);
        const ratingsById = new Map<string, { avg: number; count: number }>();
        const librarySet = new Set<string>();

        if (bookIds.length) {
            const ratingRows = await BookReview.createQueryBuilder("review")
                .select("review.bookId", "bookId")
                .addSelect("AVG(review.rating)", "avg")
                .addSelect("COUNT(*)", "count")
                .where("review.bookId IN (:...bookIds)", { bookIds })
                .andWhere(notModerated("review"))
                .groupBy("review.bookId")
                .getRawMany();
            for (const r of ratingRows) {
                ratingsById.set(String(r.bookId), {
                    avg: parseFloat(Number(r.avg).toFixed(2)),
                    count: Number(r.count),
                });
            }

            // Query publique : isInLibrary n'est calculé que pour un visiteur
            // connecté.
            const user = await getCurrentUser(context);
            if (user) {
                const libRows = await UserBook.createQueryBuilder("ub")
                    .select("ub.bookId", "bookId")
                    .where("ub.userId = :userId", { userId: user.id })
                    .andWhere("ub.bookId IN (:...bookIds)", { bookIds })
                    .getRawMany();
                for (const r of libRows) librarySet.add(String(r.bookId));
            }
        }

        const results: BookSearchResult[] = dbBooks.map((b) => {
            const rating = ratingsById.get(b.id);
            return {
                id: b.id,
                title: b.title,
                author: authorName(b),
                authorId: b.author.id,
                category: b.category?.name,
                format: b.format,
                averageRating: rating ? rating.avg : undefined,
                reviewCount: rating ? rating.count : 0,
                isInLibrary: librarySet.has(b.id),
                isImported: b.isImported,
                isIncomplete: isImportedBookIncomplete(b),
                isbn13: b.isbn13,
                year: b.publishedYear,
                publisher: b.publisher,
                language: b.language,
                coverUrl: b.coverUrl,
                isInDatabase: true,
            };
        });

        return {
            results,
            totalCount,
            hasMore: page < MAX_DB_PAGE && page * DB_PAGE_SIZE < totalCount,
        };
    }

    /**
     * Catalogues externes (Google Books + Open Library), toujours proposés :
     * le cache et les budgets d'appels (par IP et global) protègent les
     * quotas. Budget épuisé → liste vide. Les livres déjà en base (même ISBN
     * ou même œuvre) sont écartés.
     */
    @Query(() => [BookSearchResult])
    async searchExternalBooks(
        @Arg("query") query: string,
        @Ctx() context: Context,
    ): Promise<BookSearchResult[]> {
        const trimmed = validSearchQuery(query);
        if (!trimmed) return [];

        const external = await externalBookSearch.search(trimmed, context.ip);
        if (!external.length) return [];

        const isbns = external.map((b) => b.isbn13).filter(Boolean);
        const [byIsbn, byQuery] = await Promise.all([
            Book.find({
                select: { id: true, title: true, isbn13: true },
                where: { isbn13: In(isbns) },
            }),
            matchingBooksQuery(trimmed).limit(KNOWN_BOOKS_LIMIT).getMany(),
        ]);
        const known: BookSearchResult[] = [
            ...byIsbn.map((b) => ({
                title: b.title,
                isbn13: b.isbn13,
                isInDatabase: true,
            })),
            ...byQuery.map((b) => ({
                title: b.title,
                author: authorName(b),
                isbn13: b.isbn13,
                isInDatabase: true,
            })),
        ];
        return excludeKnownBooks(external, known);
    }

    @Query(() => BookSearchResult, { nullable: true })
    async previewBook(
        @Arg("isbn13") rawIsbn13: string,
        @Ctx() context: Context,
    ): Promise<BookSearchResult | null> {
        const isbn13 = normalizeIsbn13(rawIsbn13);
        // Vérifier si déjà en DB
        const dbBook = await Book.findOne({
            where: { isbn13 },
            relations: { author: true },
        });

        if (dbBook) {
            return {
                id: dbBook.id,
                title: dbBook.title,
                author: `${dbBook.author.firstname} ${dbBook.author.lastname}`.trim(),
                isbn13: dbBook.isbn13,
                year: dbBook.publishedYear,
                publisher: dbBook.publisher,
                language: dbBook.language,
                coverUrl: dbBook.coverUrl,
                isInDatabase: true,
            };
        }

        enforceRateLimit("externalBookLookup", context.ip);

        const merged = await this.lookupIsbn(isbn13);
        if (!merged) return null;

        // Signal « auteur déjà dans la maison » : l'auteur existe-t-il déjà en
        // BDD (même découpage prénom/nom que celui utilisé à l'import) ?
        if (merged.author) {
            const { firstname, lastname } = parseFullName(merged.author);
            const knownAuthor = await Author.findOne({
                where: { firstname, lastname },
            });
            if (knownAuthor) {
                merged.authorId = knownAuthor.id;
                merged.authorBookCount = await Book.count({
                    where: { author: { id: knownAuthor.id } },
                });
            }
        }

        return merged;
    }

    /**
     * Open Library et Google Books interrogés en parallèle et fusionnés
     * (`mergeIsbnLookup`) : la prévisualisation et l'import voient la même
     * fiche.
     */
    private async lookupIsbn(isbn13: string): Promise<BookSearchResult | null> {
        const [ol, gb] = await Promise.all([
            this.olService.findByIsbn(isbn13),
            this.gbService.findByIsbn(isbn13),
        ]);
        const merged = mergeIsbnLookup(ol, gb, isbn13);
        if (!merged) return null;
        const sources = [ol, gb].flatMap((found) => found?.source ?? []);
        return { ...merged, sources };
    }

    /** Image d'une source copiée sur Cloudinary ; null si absente ou refusée. */
    private async uploadCover(sourceUrl?: string): Promise<string | null> {
        if (!sourceUrl) return null;
        return this.cloudinaryService.uploadFromUrl(sourceUrl, "books");
    }

    /**
     * Cherche une couverture pour un livre qui n'en a pas : les deux sources
     * sont réinterrogées par l'ISBN-13, l'image passe par Cloudinary. Réservé
     * à celui qui a ajouté le livre et à l'admin ; un livre qui a déjà sa
     * couverture est refusé, rien ne la remplace.
     */
    @Authorized()
    @Mutation(() => Book)
    async findBookCover(
        @Arg("bookId", () => ID) bookId: string,
        @Ctx() ctx: Context,
    ): Promise<Book> {
        const user = await requireUser(ctx);

        const book = await Book.findOne({
            where: { id: bookId },
            relations: { user: true },
        });
        if (!book)
            throw new AppError("Livre introuvable", 404, "NotFoundError");
        // Livre orphelin (créateur effacé) : seul l'admin passe.
        if (!isOwnerOrAdmin(book.user?.id ?? "", user))
            throw new AppError(
                "Seul le lecteur qui a ajouté ce livre peut lui chercher une couverture",
                403,
                "ForbiddenError",
            );
        if (book.coverUrl)
            throw new AppError(
                "Ce livre a déjà une couverture",
                409,
                "ConflictError",
            );

        // Mêmes appels externes et Cloudinary que l'import : même quota.
        enforceRateLimit("importBook", ctx.ip);

        const found = await this.lookupIsbn(book.isbn13);
        const coverUrl = await this.uploadCover(found?.coverUrl);
        if (!coverUrl)
            throw new AppError(
                "Aucune couverture trouvée pour cet ISBN",
                404,
                "NotFoundError",
            );

        book.coverUrl = coverUrl;
        await book.save();
        return book;
    }

    @Authorized()
    @Mutation(() => Book)
    async importBook(
        @Arg("isbn13") rawIsbn13: string,
        @Ctx() ctx: Context,
        // Saisi dans l'aperçu, seulement si aucune source ne connaît l'auteur.
        @Arg("authorName", () => String, { nullable: true })
        authorName?: string | null,
    ): Promise<Book> {
        const isbn13 = normalizeIsbn13(rawIsbn13);
        enforceRateLimit("importBook", ctx.ip);

        const user = await requireUser(ctx);

        // Vérif doublon
        const existing = await Book.findOne({ where: { isbn13 } });
        if (existing)
            throw new AppError(
                "Ce livre est déjà dans la bibliothèque",
                409,
                "ConflictError",
            );

        const result = await this.lookupIsbn(isbn13);
        if (!result)
            throw new AppError(
                "Livre introuvable dans les sources externes",
                404,
                "NotFoundError",
            );

        // Avant tout envoi de couverture : un import sans auteur est refusé.
        const authorFullName = importAuthorName(result.author, authorName);

        // Couverture → Cloudinary (non bloquant si échec)
        const coverUrl = (await this.uploadCover(result.coverUrl)) ?? undefined;

        const author = await getOrCreateAuthorByFullName(authorFullName, user);

        // Genre déduit des catalogues, « Autre » au moindre doute.
        const categories = await Category.find({ order: { name: "ASC" } });
        let category =
            guessCategory(result.subjects ?? [], categories) ??
            categories.find(({ name }) => name === FALLBACK_CATEGORY_NAME);
        if (!category) {
            category = Category.create({ name: FALLBACK_CATEGORY_NAME });
            await category.save();
        }

        const book = Book.create({
            title: result.title,
            summary: result.description ?? IMPORTED_SUMMARY_PLACEHOLDER,
            isbn13,
            pageCount: result.pageCount ?? 0,
            publishedYear: result.year ?? 0,
            language: result.language ?? "fr",
            publisher: result.publisher ?? "Inconnu",
            // Les sources ne donnent pas le format de façon fiable : le
            // lecteur le choisit en complétant la fiche.
            format: null,
            coverUrl,
            author,
            category,
            user,
            isImported: true,
        });

        try {
            await book.save();
        } catch (error: any) {
            if (error.code === "23505") {
                if (error.detail?.includes("title")) {
                    throw new AppError(
                        "Un livre avec ce titre existe déjà",
                        409,
                        "ConflictError",
                    );
                }
                throw new AppError(
                    "Ce livre est déjà dans la bibliothèque",
                    409,
                    "ConflictError",
                );
            }
            throw new AppError(
                "Erreur lors de l'import du livre",
                500,
                "InternalServerError",
            );
        }

        await grantXpService(user, UserActionType.BOOK_IMPORTED, {
            xpKey: xpKeys.isbn13(isbn13),
            targetId: book.id,
            metadata: { title: book.title },
        });

        return book;
    }
}
