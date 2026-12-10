/**
 * @packageDocumentation
 * @category Resolvers
 * @description
 * This module provides GraphQL resolvers for book-related operations.
 * It handles book creation, retrieval, update, and deletion.
 */

import { andWhereBookFilters } from "../../../utils/book-filters";
import { BookListItem } from "../../../database/entities/book/book-list-item";
import { compactBookListPositions } from "../../../services/bookLists/book-list-positions";
import { syncBookListPublication } from "../../../services/bookLists/book-list-publication";
import { removeBookQuoteActions } from "../../../services/quotes/quote-feed-action";
import {
    Arg,
    Authorized,
    Ctx,
    FieldResolver,
    Float,
    ID,
    Int,
    Mutation,
    Query,
    Resolver,
    Root,
} from "type-graphql";
import { andWhereSearchMatches } from "../../../utils/search-terms";
import { AppError } from "../../../middlewares/error-handler";
import { Context, UserActionType } from "../../../types/types";
import { Book } from "../../../database/entities/book/book";
import { CreateBookInput } from "../../inputs/create/book/create-book-input";
import { Category } from "../../../database/entities/category/category";
import { UpdateBookInput } from "../../inputs/update/book/update-book-input";
import { BooksResult } from "../../../database/filteredResults/books/books-result";
import { BooksQueryInput } from "../../queries/books/books-query-input";
import { In } from "typeorm";
import { ReadingSession } from "../../../database/entities/user/reading-session";
import { UserActions } from "../../../database/entities/user/user-actions";
import { dataSource } from "../../../database/config/datasource";
import { clampPagination } from "../../../utils/pagination";
import { isOwnerOrAdmin, isOwnerOrStaff } from "../../../utils/authorizations";
import { isStaff, notModerated } from "../../../utils/visibility";
import { grantXpService } from "../../../services/grind/grant-xp-service";
import { xpKeys } from "../../../utils/xp-keys";
import { getOrCreateAuthorByFullName } from "../../../utils/author-factory";
import { BookReview } from "../../../database/entities/book/bookReview";
import { UserBook } from "../../../database/entities/user/user-book";
import { requireUser } from "../../../utils/current-user";
import { logger } from "../../../utils/logger";
import {
    isImportedBookIncomplete,
    missingImportedBookFields,
    MissingBookField,
    MissingBookFieldEnum,
} from "../../../services/books/imported-book";

/**
 * Book Resolver
 * @description
 * Handles all book-related GraphQL mutations and queries.
 */

@Resolver(Book)
export class BooksResolver {
    /**
     * GraphQL Query to fetch all books.
     *
     * This query supports:
     * - search by title,
     * - filtering by category,
     * - sorting (by title, publication date, or page count),
     * - pagination,
     * - as well as counting total books before and after filters are applied.
     *
     * @param filters - Search filters and options for sorting/pagination.
     *
     * @returns An object containing:
     * - `allBooks`: Paginated list of books after applying filters.
     * - `totalCount`: Total number of books matching the filters.
     * - `totalCountAll`: Total number of books without filters.
     * - `page` and `limit`: Pagination metadata.
     *
     * @throws AppError - If no books are found or in case of a server error.
     */
    @Query(() => BooksResult)
    async books(
        @Arg("filters", () => BooksQueryInput, { nullable: true })
        filters: BooksQueryInput,
    ): Promise<BooksResult> {
        const {
            search,
            categoryIds,
            format,
            language,
            page = 1,
            limit = 12,
        } = filters || {};

        // Retrieve the base query with all books created
        const baseQuery = Book.createQueryBuilder("book")
            .leftJoinAndSelect("book.user", "user")
            .leftJoinAndSelect("book.category", "category")
            .leftJoinAndSelect("book.author", "author");

        // Get the total number of unfiltered books and clone the query to apply filters
        const [totalCountAll, filteredQuery] = await Promise.all([
            baseQuery.getCount(),
            baseQuery.clone(),
        ]);

        // Chaque mot doit apparaître dans le titre, l'auteur ou l'éditeur
        // (« Victor Hugo », « hugo misérables »), ou ISBN complet.
        const isSearching = Boolean(search?.trim());
        if (isSearching) {
            andWhereSearchMatches(filteredQuery, search!, {
                text: [
                    "book.title",
                    "author.firstname",
                    "author.lastname",
                    "book.publisher",
                ],
                isbn: "book.isbn13",
            });
        }

        andWhereBookFilters(filteredQuery, { categoryIds, format, language });

        // Get the total number of books matching the filters (for pagination)
        const totalCount = await filteredQuery.getCount();

        // Ordre total, sinon PostgreSQL peut répéter ou sauter un livre d'une
        // page à l'autre : par titre pendant une recherche, sinon par ordre
        // d'ajout.
        if (isSearching) filteredQuery.orderBy("book.title", "ASC");
        else filteredQuery.orderBy("book.createdAt", "ASC");
        filteredQuery
            .addOrderBy("book.id", "ASC")
            .skip((page - 1) * limit)
            .take(limit);

        const allBooks = await filteredQuery.getMany();

        if (!allBooks) {
            throw new AppError("Books not found", 404, "NotFoundError");
        }

        return {
            allBooks,
            totalCount,
            totalCountAll,
            page,
            limit,
        };
    }

    /**
     * Query to get a specific book by its ID.
     *
     * @param id - The ID of the book to fetch.
     *
     * @returns A Book object if found, or null if not.
     *
     * This query retrieves a specific book along with its user and category.
     *
     * @throws AppError - If the book is not found or if a server error occurs.
     */
    @Query(() => Book, { nullable: true })
    async book(@Arg("id", () => ID) id: string): Promise<Book | null> {
        const book = await Book.findOne({
            where: { id },
            relations: {
                user: true,
                category: true,
                author: true,
            },
        });

        if (!book) {
            throw new AppError("Book not found", 404, "NotFoundError");
        }

        return book;
    }

    /**
     * Mutation to create a new book.
     *
     * @param data - The input data containing all required book fields.
     * @param context - The context object that contains the currently authenticated user.
     *
     * @returns The newly created Book object.
     *
     * Only users with the role `User` or `Admin` can create a book.
     * The book is automatically linked to the authenticated user.
     *
     * @throws AppError - If the category is not found or on save failure.
     */
    @Authorized()
    @Mutation(() => Book)
    async createBook(
        @Arg("data", () => CreateBookInput) data: CreateBookInput,
        @Ctx() context: Context,
    ): Promise<Book> {
        const user = await requireUser(context);

        const category = await Category.findOne({
            where: { id: data.category },
        });

        if (!category) {
            throw new AppError("Category not found", 404, "NotFoundError");
        }

        const newBook = await dataSource.transaction(async (manager) => {
            const authorEntity = await getOrCreateAuthorByFullName(
                data.author,
                user,
                manager,
            );

            const book = new Book();

            Object.assign(book, data, {
                user,
                category,
                author: authorEntity,
            });

            return manager.save(book);
        });

        await grantXpService(user, UserActionType.BOOK_ADDED, {
            xpKey: xpKeys.isbn13(newBook.isbn13),
            targetId: newBook.id,
            metadata: { title: newBook.title },
        });

        return newBook;
    }

    /**
     * Mutation to update an existing book.
     *
     * @param data - The input data with the fields to update (partial update supported).
     * @param context - GraphQL context containing the authenticated user.
     *
     * @returns The updated Book object, or null if not found or not permitted.
     *
     * Only the admin or the original user who created the book can update it.
     * Validates existence of the book and new category if changed.
     *
     * @throws AppError - If the book is not found, user is unauthorized, or update fails.
     */
    @Authorized()
    @Mutation(() => Book, { nullable: true })
    async updateBook(
        @Arg("data", () => UpdateBookInput) data: UpdateBookInput,
        @Ctx() context: Context,
    ): Promise<Book | null> {
        const user = await requireUser(context);

        const book = await Book.findOne({
            // L'admin et le modérateur (signalement) peuvent corriger la fiche
            // de n'importe qui ; les autres ne voient que leurs propres livres.
            where: isStaff(user)
                ? { id: data.id }
                : { id: data.id, user: { id: user.id } },
            relations: {
                user: true,
                category: true,
                author: true,
            },
        });

        if (!book) {
            throw new AppError("Book not found", 404, "BookNotFoundError");
        }

        if (!isOwnerOrStaff(book.user?.id ?? "", user)) {
            throw new AppError(
                "Not authorized to update this book",
                403,
                "ForbiddenError",
            );
        }

        // Avant toute modification : la nouvelle catégorie compte déjà pour
        // la complétion, la lire après ferait passer la fiche pour complète.
        const wasIncomplete = isImportedBookIncomplete(book);

        const { id, category, author, ...updateData } = data;

        if (category) {
            const categoryBook = await Category.findOne({
                where: { id: category },
            });
            if (!categoryBook) {
                throw new AppError("Category not found", 404, "NotFoundError");
            }
            book.category = categoryBook;
        }

        if (author) {
            const authorEntity = await getOrCreateAuthorByFullName(
                author,
                user,
            );
            book.author = authorEntity;
        }

        Object.assign(book, updateData);

        await book.save();

        if (wasIncomplete && !isImportedBookIncomplete(book)) {
            await grantXpService(user, UserActionType.BOOK_COMPLETED, {
                xpKey: xpKeys.book(book.id),
                targetId: book.id,
                metadata: { title: book.title },
            });
        }

        return book;
    }

    /**
     * Mutation to delete an existing book.
     *
     * @param id - The ID of the book to delete.
     * @param context - GraphQL context containing the authenticated user.
     *
     * @returns The deleted Book object (with ID), or null if not found.
     *
     * Only the admin or the book's owner can perform this action.
     *
     * @throws AppError - If the book is not found, user is unauthorized, or deletion fails.
     */
    @Authorized()
    @Mutation(() => Book, { nullable: true })
    async deleteBook(
        @Arg("id", () => ID) id: string,
        @Ctx() context: Context,
    ): Promise<Book | null> {
        const user = await requireUser(context);

        const book = await Book.findOne({
            where: { id },
            relations: {
                user: true,
            },
        });

        if (!book) {
            throw new AppError("Book not found", 404, "BookNotFoundError");
        }

        if (!isOwnerOrAdmin(book.user?.id ?? "", user)) {
            throw new AppError(
                "Not authorized to delete this book",
                403,
                "ForbiddenError",
            );
        }

        const sessions = await ReadingSession.find({
            where: { userBook: { book: { id } } },
            select: { id: true },
        });
        if (sessions.length > 0) {
            await UserActions.delete({
                type: UserActionType.READING_NOTE_SHARED,
                targetId: In(sessions.map((s) => s.id)),
            });
        }

        await removeBookQuoteActions(id);

        // Relevées avant la suppression : la cascade retire les éléments.
        const listItems = await BookListItem.find({
            where: { book: { id } },
            relations: { list: true },
        });

        await book.remove();
        book.id = id;

        for (const listId of new Set(listItems.map((item) => item.list.id))) {
            await compactBookListPositions(listId);
            await syncBookListPublication(listId);
        }

        return book;
    }

    /* ========================================================================
     * FIELD RESOLVERS - Computed fields for Book entity
     * ======================================================================== */

    /**
     * Fiche importée à compléter (`missingImportedBookFields`, même règle que
     * l'XP de complétion).
     */
    @FieldResolver(() => Boolean)
    async isIncomplete(@Root() book: Book): Promise<boolean> {
        return (await this.missingFields(book)).length > 0;
    }

    /** Champs que le bandeau de complétion nomme (« summary », « pageCount », « category »). */
    @FieldResolver(() => [MissingBookFieldEnum])
    async missingFields(@Root() book: Book): Promise<MissingBookField[]> {
        if (!book.isImported) return [];
        // Une query qui n'a pas joint la catégorie la fait lire ici, pour les
        // seuls livres importés.
        // Gardée sur l'objet : `isIncomplete`, demandé avec, ne relit pas.
        book.category ??= (await Category.findOne({
            where: { books: { id: book.id } },
        })) as Category;
        if (!book.category) return [];
        return missingImportedBookFields(book);
    }

    /**
     * Field Resolver: Average rating for a book
     *
     * @description
     * Calculates the average rating across all reviews for this book.
     * Uses SQL AVG function for optimal performance.
     *
     * @param book - The parent Book object from the query.
     *
     * @returns The average rating as a float (e.g., 4.2), or null if no reviews exist.
     *
     * @example
     * ```graphql
     * query {
     *   book(id: "<uuid>") {
     *     title
     *     averageRating  # Returns: 4.2
     *   }
     * }
     * ```
     */
    @FieldResolver(() => Float, { nullable: true })
    async averageRating(
        @Root() book: Book,
        @Ctx() context: Context,
    ): Promise<number | null> {
        return context.loaders.averageRating.load(book.id);
    }

    /**
     * Field Resolver: Total number of reviews for a book
     *
     * @description
     * Counts the total number of reviews written for this book.
     *
     * @param book - The parent Book object from the query.
     *
     * @returns The count of reviews as an integer.
     *
     * @example
     * ```graphql
     * query {
     *   book(id: "<uuid>") {
     *     title
     *     reviewCount  # Returns: 42
     *   }
     * }
     * ```
     */
    @FieldResolver(() => Int)
    async reviewCount(
        @Root() book: Book,
        @Ctx() context: Context,
    ): Promise<number> {
        return context.loaders.reviewCount.load(book.id);
    }

    /**
     * Field Resolver: Total number of recommendations for a book
     *
     * @description
     * Counts how many users have recommended this book.
     *
     * @param book - The parent Book object from the query.
     *
     * @returns The count of recommendations as an integer.
     *
     * @example
     * ```graphql
     * query {
     *   book(id: "<uuid>") {
     *     title
     *     recommendationCount  # Returns: 327
     *   }
     * }
     * ```
     */
    @FieldResolver(() => Int)
    async recommendationCount(
        @Root() book: Book,
        @Ctx() context: Context,
    ): Promise<number> {
        return context.loaders.recommendationCount.load(book.id);
    }

    /**
     * Field Resolver: Check if the current user has reviewed this book
     *
     * @description
     * Returns true if the authenticated user has already written a review
     * for this book, false otherwise. Returns false for unauthenticated users.
     *
     * @param book - The parent Book object from the query.
     * @param context - GraphQL context containing the authenticated user.
     *
     * @returns Boolean indicating if the user has reviewed the book.
     *
     * @example
     * ```graphql
     * query {
     *   book(id: "<uuid>") {
     *     title
     *     hasUserReviewed  # Returns: true or false
     *   }
     * }
     * ```
     */
    @FieldResolver(() => Boolean)
    async hasUserReviewed(
        @Root() book: Book,
        @Ctx() context: Context,
    ): Promise<boolean> {
        return context.loaders.hasUserReviewed.load(book.id);
    }

    /**
     * Field Resolver: Check if the current user has recommended this book
     *
     * @description
     * Returns true if the authenticated user has recommended this book,
     * false otherwise. Returns false for unauthenticated users.
     *
     * @param book - The parent Book object from the query.
     * @param context - GraphQL context containing the authenticated user.
     *
     * @returns Boolean indicating if the user has recommended the book.
     *
     * @example
     * ```graphql
     * query {
     *   book(id: "<uuid>") {
     *     title
     *     hasUserRecommended  # Returns: true or false
     *   }
     * }
     * ```
     */
    @FieldResolver(() => Boolean)
    async hasUserRecommended(
        @Root() book: Book,
        @Ctx() context: Context,
    ): Promise<boolean> {
        return context.loaders.hasUserRecommended.load(book.id);
    }

    /**
     * Field Resolver: Check if the book is in the current user's library
     *
     * @description
     * Returns true if the authenticated user has this book in their personal
     * library (a UserBook entry links them), false otherwise. Returns false for
     * unauthenticated users.
     *
     * @param book - The parent Book object from the query.
     * @param context - GraphQL context containing the authenticated user.
     *
     * @returns Boolean indicating if the book is in the user's library.
     *
     * @example
     * ```graphql
     * query {
     *   book(id: "<uuid>") {
     *     title
     *     isInLibrary  # Returns: true or false
     *   }
     * }
     * ```
     */
    @FieldResolver(() => Boolean)
    async isInLibrary(
        @Root() book: Book,
        @Ctx() context: Context,
    ): Promise<boolean> {
        return context.loaders.isInLibrary.load(book.id);
    }

    /**
     * Field Resolver: Get top reviews sorted by helpfulness
     *
     * @description
     * Returns the most helpful reviews for this book, sorted by the number
     * of "helpful" votes. Useful for displaying featured reviews on the book page.
     *
     * @param book - The parent Book object from the query.
     * @param limit - Maximum number of reviews to return (default: 5).
     *
     * @returns Array of BookReview objects, ordered by helpfulness.
     *
     * @example
     * ```graphql
     * query {
     *   book(id: "<uuid>") {
     *     title
     *     topReviews(limit: 3) {
     *       reviewText
     *       rating
     *       user { userName }
     *     }
     *   }
     * }
     * ```
     */
    @FieldResolver(() => [BookReview])
    async topReviews(
        @Root() book: Book,
        @Arg("limit", () => Int, { defaultValue: 5 }) limit: number,
    ): Promise<BookReview[]> {
        try {
            const reviews = await BookReview.createQueryBuilder("review")
                .leftJoinAndSelect("review.user", "user")
                .where("review.bookId = :bookId", { bookId: book.id })
                // Mise en avant identique pour tous : jamais une critique masquée.
                .andWhere(notModerated("review"))
                .addSelect(
                    `(SELECT COUNT(*) FROM "book_review_vote" "bv" WHERE "bv"."reviewId" = "review"."id" AND "bv"."isHelpful" = true)`,
                    "helpfulvotecount",
                )
                .orderBy("helpfulvotecount", "DESC")
                .addOrderBy("review.createdAt", "DESC")
                .limit(clampPagination(1, limit).limit)
                .getMany();

            return reviews;
        } catch (error) {
            logger.error(
                { err: error },
                "Lecture des meilleures critiques en échec",
            );
            return [];
        }
    }

    /** Critique de l'utilisateur courant sur ce livre (null si aucune ou visiteur). */
    @FieldResolver(() => BookReview, { nullable: true })
    myReview(
        @Root() book: Book,
        @Ctx() context: Context,
    ): Promise<BookReview | null> {
        return context.loaders.myReview.load(book.id);
    }

    /** Entrée de bibliothèque de l'utilisateur courant pour ce livre (statut, date de lecture). */
    @FieldResolver(() => UserBook, { nullable: true })
    myUserBook(
        @Root() book: Book,
        @Ctx() context: Context,
    ): Promise<UserBook | null> {
        return context.loaders.myUserBook.load(book.id);
    }
}
