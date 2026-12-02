/**
 * @packageDocumentation
 * @category Resolvers
 * @description
 * GraphQL resolvers for operations related to `UserBook` (the link between a user
 * and a book in their personal library).  
 *
 * This module provides:
 * - searching, filtering, sorting, and paginating user books,
 * - fetching a single user book by ID,
 * - adding a book to a user’s library,
 * - removing a book from a user’s library (with proper authorization).
 *
 * Note: This resolver does **not** create or edit `Book` entities themselves;
 * it only manages `UserBook` entries referencing existing books.
 */

import { findVisibleList } from "../../../services/bookLists/find-visible-list";
import {
    Arg,
    Authorized,
    Ctx,
    FieldResolver,
    ID,
    Int,
    Mutation,
    Query,
    Resolver,
    Root,
} from "type-graphql";
import { AppError } from "../../../middlewares/error-handler";
import { Context, ReadingStatus, UserActionType } from "../../../types/types";
import { Book } from "../../../database/entities/book/book";
import { Brackets, In } from "typeorm";
import { grantXpService } from "../../../services/grind/grant-xp-service";
import { xpKeys } from "../../../utils/xp-keys";
import { UserBooksResult } from "../../../database/filteredResults/user/user-books-result";
import { UserBookStatusCounts } from "../../../database/filteredResults/user/user-book-status-counts";
import { UserBooksQueryInput } from "../../queries/user/user-books-input";
import { UserBook } from "../../../database/entities/user/user-book";
import { CreateUserBookInput } from "../../inputs/create/user/create-user-book-input";
import { UpdateUserBookInput } from "../../inputs/update/user/update-user-book-input";
import { checkReadingGoal } from "../../../services/gamification/reading-goal-service";
import { assertNotInFuture, parisToday } from "../../../utils/paris-date";
import { requireUser } from "../../../utils/current-user";
import { canViewLibrary } from "../../../utils/visibility";
import { User } from "../../../database/entities/user/user";
import { ReadingSession } from "../../../database/entities/user/reading-session";
import { UserActions } from "../../../database/entities/user/user-actions";
import { applyStatusTransition } from "../../../services/reading/reading-cycle";

/**
 * Bibliothèque consultée : celle de l'utilisateur connecté par défaut, ou
 * celle de `userId` si son propriétaire la partage (ou pour l'admin).
 * Une bibliothèque privée renvoie FORBIDDEN, un utilisateur inconnu NOT_FOUND.
 */
async function resolveLibraryOwnerId(
    context: Context,
    userId?: string | null,
): Promise<string> {
    const viewer = await requireUser(context);
    if (!userId || userId === viewer.id) return viewer.id;

    const owner = await User.findOne({
        where: { id: userId },
        select: { id: true, isLibraryPublic: true },
    });
    if (!owner) throw new AppError("User not found", 404, "NotFoundError");
    if (!canViewLibrary(viewer, owner)) {
        throw new AppError(
            "Cette bibliothèque est privée",
            403,
            "ForbiddenError",
        );
    }
    return owner.id;
}

/**
 * UserBook Resolver
 * @description
 * Handles all UserBook-related GraphQL mutations and queries.
 */

@Resolver(UserBook)
export class UserBooksResolver {
    /**
     * GraphQL Query to fetch all user books.
     *
     * This query supports:
     * - search by title,
     * - filtering by category,
     * - sorting (by title, publication date, or page count),
     * - pagination,
     * - as well as counting total user books before and after filters are applied.
     *
     * @param filters - Search filters and options for sorting/pagination.
     * @param userId - Bibliothèque d'un autre utilisateur (si partagée) ; défaut : la sienne.
     *
     * @returns An object containing:
     * - `books`: Paginated list of user books after applying filters.
     * - `totalCount`: Total number of user books matching the filters.
     * - `totalCountAll`: Total number of user books without filters.
     * - `page` and `limit`: Pagination metadata.
     *
     * @throws AppError - If no user books are found or in case of a server error.
     */
    @Authorized()
    @Query(() => UserBooksResult)
    async userBooks(
        @Arg("filters", () => UserBooksQueryInput, { nullable: true })
        filters: UserBooksQueryInput,
        @Ctx() context: Context,
        @Arg("userId", () => ID, { nullable: true }) userId?: string,
    ): Promise<UserBooksResult> {
        const ownerId = await resolveLibraryOwnerId(context, userId);
        if (filters?.listId) {
            // Une liste invisible pour le lecteur n'existe pas : 404 avant
            // toute lecture, pour ne rien révéler de son contenu.
            await findVisibleList(filters.listId, await requireUser(context));
        }

        const {
            status,
            search,
            categoryIds,
            format,
            language,
            page = 1,
            limit = 12,
        } = filters || {};

        // Retrieve the base query filtered by the authenticated user
        const baseQuery = UserBook.createQueryBuilder("userBook")
            .leftJoinAndSelect("userBook.user", "user")
            .leftJoinAndSelect("userBook.book", "book")
            .leftJoinAndSelect("book.category", "category")
            .leftJoinAndSelect("book.author", "author")
            .where("user.id = :userId", { userId: ownerId });

        // Get the total number of unfiltered books and clone the query to apply filters
        const [totalCountAll, filteredQuery] = await Promise.all([
            baseQuery.getCount(),
            baseQuery.clone(),
        ]);

        if (filters?.listId) {
            filteredQuery.andWhere(
                `EXISTS (SELECT 1 FROM "book_list_item" "bli" WHERE "bli"."listId" = :listId AND "bli"."bookId" = "book"."id")`,
                { listId: filters.listId },
            );
        }

        // Filter by status
        if (status && status.length > 0) {
            filteredQuery.andWhere("userBook.status IN (:...status)", {
                status,
            });
        }

        // Filter by title, isnb13, authors and publisher (search)
        if (search?.trim()) {
            const trimmedSearch = `%${search.trim()}%`;

            filteredQuery.andWhere(
                new Brackets((qb) => {
                    qb.where("unaccent(book.title) ILIKE unaccent(:search)", {
                        search: trimmedSearch,
                    })
                        .orWhere("book.isbn13 ILIKE :search", {
                            search: trimmedSearch,
                        })
                        .orWhere(
                            "unaccent(author.firstname) ILIKE unaccent(:search)",
                            { search: trimmedSearch },
                        )
                        .orWhere(
                            "unaccent(author.lastname) ILIKE unaccent(:search)",
                            { search: trimmedSearch },
                        )
                        .orWhere(
                            "unaccent(book.publisher) ILIKE unaccent(:search)",
                            { search: trimmedSearch },
                        );
                }),
            );
        }

        // Filter by category
        if (categoryIds && categoryIds.length > 0) {
            filteredQuery.andWhere("book.category.id IN (:...categoryIds)", {
                categoryIds,
            });
        }

        // Filter by format
        if (format && format.length > 0) {
            filteredQuery.andWhere("book.format IN (:...format)", {
                format,
            });
        }

        // Filter by language
        if (language?.trim()) {
            filteredQuery.andWhere(
                "unaccent(book.language) ILIKE unaccent(:language)",
                {
                    language: `%${language.trim()}%`,
                },
            );
        }

        // Get the total number of user's books matching the filters (for pagination)
        const totalCount = await filteredQuery.getCount();

        // Apply pagination
        filteredQuery.skip((page - 1) * limit).take(limit);

        const userBooks = await filteredQuery.getMany();

        if (!userBooks) {
            throw new AppError("Books not found", 404, "NotFoundError");
        }

        return {
            userBooks,
            totalCount,
            totalCountAll,
            page,
            limit,
        };
    }

    /**
     * Query returning the count of the authenticated user's library books per
     * reading status (across the whole collection, ignoring pagination/filters).
     * Powers the "Vos rayons" header stats and the status filter segments.
     */
    @Authorized()
    @Query(() => UserBookStatusCounts)
    async userBookStatusCounts(
        @Ctx() context: Context,
        @Arg("userId", () => ID, { nullable: true }) userId?: string,
    ): Promise<UserBookStatusCounts> {
        const ownerId = await resolveLibraryOwnerId(context, userId);

        const rows = await UserBook.createQueryBuilder("ub")
            .select("ub.status", "status")
            .addSelect("COUNT(*)", "count")
            .where("ub.userId = :userId", { userId: ownerId })
            .groupBy("ub.status")
            .getRawMany();

        const counts: UserBookStatusCounts = {
            total: 0,
            toRead: 0,
            reading: 0,
            read: 0,
            paused: 0,
            abandoned: 0,
        };
        for (const row of rows) {
            const n = Number(row.count);
            counts.total += n;
            if (row.status === ReadingStatus.TO_READ) counts.toRead = n;
            else if (row.status === ReadingStatus.READING) counts.reading = n;
            else if (row.status === ReadingStatus.READ) counts.read = n;
            else if (row.status === ReadingStatus.PAUSED) counts.paused = n;
            else if (row.status === ReadingStatus.ABANDONED)
                counts.abandoned = n;
        }
        return counts;
    }

    /**
     * Query to get a specific user book by its ID.
     *
     * @param id - The ID of the user book to fetch.
     *
     * @returns A UserBook object if found, or null if not.
     *
     * This query retrieves a specific user book along with its user and book data.
     * Celle d'un autre lecteur se lit si sa bibliothèque est partagée (`canViewLibrary`).
     *
     * @throws AppError - 404 si l'entrée n'existe pas, 403 si la bibliothèque est privée.
     */
    @Authorized()
    @Query(() => UserBook, { nullable: true })
    async userBook(
        @Arg("id", () => ID) id: string,
        @Ctx() context: Context,
    ): Promise<UserBook | null> {
        const viewer = await requireUser(context);

        const userBook = await UserBook.findOne({
            where: { id },
            relations: {
                user: true,
                book: { author: true, category: true },
            },
        });

        if (!userBook) {
            throw new AppError("Book not found", 404, "NotFoundError");
        }
        // Carnet d'un autre lecteur : même règle que sa bibliothèque.
        if (!canViewLibrary(viewer, userBook.user)) {
            throw new AppError(
                "Cette bibliothèque est privée",
                403,
                "ForbiddenError",
            );
        }

        return userBook;
    }

    /**
     * Mutation to create a new user book.
     *
     * @param data - The input data containing all required user book fields.
     * @param context - The context object that contains the currently authenticated user.
     *
     * @returns The newly created UserBook object.
     *
     * Only users with the role `User` or `Admin` can create a user book.
     * The user book is automatically linked to the authenticated user and references an existing book.
     *
     * @throws AppError - If the book is not found, the user book already exists, or on save failure.
     */
    @Authorized()
    @Mutation(() => UserBook)
    async createUserBook(
        @Arg("data", () => CreateUserBookInput) data: CreateUserBookInput,
        @Ctx() context: Context,
    ): Promise<UserBook> {
        const user = await requireUser(context);
        assertNotInFuture(data.finishedAt);

        const { bookId, ...rest } = data;

        const book = await Book.findOne({ where: { id: data.bookId } });

        if (!book) {
            throw new AppError("Book not found", 404, "NotFoundError");
        }

        const existing = await UserBook.findOne({
            where: { user: { id: user.id }, book: { id: book.id } },
        });

        if (existing) {
            throw new AppError(
                "Book already in user's library",
                409,
                "ConflictError",
            );
        }

        const newUserBook = new UserBook();

        Object.assign(newUserBook, rest, { user, book });
        // Lu sans date : terminé aujourd'hui, « Lu le » corrige une lecture ancienne.
        if (
            newUserBook.status === ReadingStatus.READ &&
            !newUserBook.finishedAt
        ) {
            newUserBook.finishedAt = parisToday();
        }

        await newUserBook.save();

        await grantXpService(user, UserActionType.BOOK_ADDED_TO_LIBRARY, {
            xpKey: xpKeys.book(book.id),
            targetId: newUserBook.id,
            metadata: { title: book.title },
        });

        if (newUserBook.status === ReadingStatus.READ) {
            await grantXpService(user, UserActionType.BOOK_FINISHED, {
                xpKey: xpKeys.book(book.id),
                targetId: newUserBook.id,
                metadata: { to: newUserBook.status, title: book.title },
            });
        }

        if (newUserBook.status === ReadingStatus.READ) {
            await checkReadingGoal(user);
        }

        const userBookWithRelations = await UserBook.findOne({
            where: { id: newUserBook.id },
            relations: {
                user: true,
                book: {
                    author: true,
                    category: true,
                },
            },
        });

        return userBookWithRelations!;
    }

    /**
     * Mutation to update an existing user book.
     *
     * @param data - The input data containing fields to update.
     * @param context - The context object that contains the currently authenticated user.
     *
     * @returns The updated UserBook object.
     *
     * Only users with the role `User` or `Admin` can update a user book.
     * The user can only update their own books (lookup scoped to the user).
     *
     * @throws AppError - If the user book is not found, user is unauthorized, or update fails.
     */
    @Authorized()
    @Mutation(() => UserBook, { nullable: true })
    async updateUserBook(
        @Arg("data", () => UpdateUserBookInput) data: UpdateUserBookInput,
        @Ctx() context: Context,
    ): Promise<UserBook> {
        const user = await requireUser(context);
        assertNotInFuture(data.finishedAt);

        const userBook = await UserBook.findOne({
            where: {
                id: data.id,
                user: { id: user.id },
            },
            relations: {
                user: true,
                book: {
                    author: true,
                    category: true,
                },
            },
        });

        if (!userBook) {
            throw new AppError("User book not found", 404, "NotFoundError");
        }

        // Track if status changed to READ
        const wasRead = userBook.status === ReadingStatus.READ;

        const { id, ...updateData } = data;

        // Sortie de « lu » : relecture ou correction, avant les dates fournies
        if (data.status && data.status !== userBook.status) {
            applyStatusTransition(
                userBook,
                userBook.status,
                data.status,
                parisToday(),
            );
        }

        // Apply updates (une date fournie l'emporte sur la transition)
        Object.assign(
            userBook,
            Object.fromEntries(
                Object.entries(updateData).filter(([, v]) => v !== undefined),
            ),
        );

        // Lecture terminée dans l'app : datée du jour, sauf date fournie.
        const becameRead = !wasRead && userBook.status === ReadingStatus.READ;
        if (becameRead && data.finishedAt === undefined) {
            userBook.finishedAt = parisToday();
        }

        await userBook.save();

        // Grant XP if book status changed to READ
        if (!wasRead && userBook.status === ReadingStatus.READ) {
            await grantXpService(user, UserActionType.BOOK_FINISHED, {
                xpKey: xpKeys.book(userBook.book.id),
                targetId: userBook.id,
                metadata: { to: userBook.status, title: userBook.book.title },
            });
        }

        if (userBook.status === ReadingStatus.READ && userBook.finishedAt) {
            await checkReadingGoal(user);
        }

        // Reload with all relations
        const updatedUserBook = await UserBook.findOne({
            where: { id: userBook.id },
            relations: {
                user: true,
                book: {
                    author: true,
                    category: true,
                },
            },
        });

        return updatedUserBook!;
    }

    /**
     * Mutation to delete an existing user book.
     *
     * @param id - The ID of the user book to delete.
     * @param context - GraphQL context containing the authenticated user.
     *
     * @returns The deleted UserBook object (with ID), or null if not found.
     *
     * Only the owner can perform this action: the lookup is scoped to the
     * authenticated user, so another user's entry is simply not found.
     *
     * @throws AppError - If the user book is not found, user is unauthorized, or deletion fails.
     */
    @Authorized()
    @Mutation(() => UserBook, { nullable: true })
    async deleteUserBook(
        @Arg("id", () => ID) id: string,
        @Ctx() context: Context,
    ): Promise<UserBook | null> {
        const user = await requireUser(context);

        const userBook = await UserBook.findOne({
            where: {
                id,
                user: { id: user.id },
            },
            relations: {
                user: true,
            },
        });

        if (!userBook) {
            throw new AppError("Book not found", 404, "BookNotFoundError");
        }

        const sessions = await ReadingSession.find({
            where: { userBook: { id } },
            select: { id: true },
        });
        if (sessions.length > 0) {
            await UserActions.delete({
                type: UserActionType.READING_NOTE_SHARED,
                targetId: In(sessions.map((s) => s.id)),
            });
        }

        await userBook.remove();
        userBook.id = id;

        return userBook;
    }

    /** Page de la dernière session de la lecture en cours (null sans session). */
    @FieldResolver(() => Int, { nullable: true })
    currentPage(
        @Root() userBook: UserBook,
        @Ctx() context: Context,
    ): Promise<number | null> {
        return context.loaders.currentPage.load(userBook.id);
    }

    /** Nombre de notes de lecture ; null pour tout autre que le propriétaire. */
    @FieldResolver(() => Int, { nullable: true })
    noteCount(
        @Root() userBook: UserBook,
        @Ctx() context: Context,
    ): Promise<number | null> {
        return context.loaders.noteCount.load(userBook.id);
    }
}
