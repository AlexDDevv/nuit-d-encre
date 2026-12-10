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
    Resolver,
    Root,
} from "type-graphql";
import { User } from "../../../database/entities/user/user";
import {
    BookListItemsResult,
    BookListsResult,
} from "../../../database/filteredResults/books/book-lists-result";
import { clampPagination } from "../../../utils/pagination";
import { EntityManager } from "typeorm";
import { dataSource } from "../../../database/config/datasource";
import { Book } from "../../../database/entities/book/book";
import { BookListItem } from "../../../database/entities/book/book-list-item";
import { BookList } from "../../../database/entities/book/book-list";
import { AppError } from "../../../middlewares/error-handler";
import { enforceRateLimit } from "../../../middlewares/rate-limiter";
import {
    removeBookListSharedAction,
    syncBookListPublication,
} from "../../../services/bookLists/book-list-publication";
import { Context } from "../../../types/types";
import { isOwnerOrAdmin } from "../../../utils/authorizations";
import { getCurrentUser, requireUser } from "../../../utils/current-user";
import {
    andWhereVisible,
    bookListVisibility,
    canViewBookList,
    moderationVisibility,
    notModerated,
} from "../../../utils/visibility";
import { compactBookListPositions } from "../../../services/bookLists/book-list-positions";
import { findVisibleList } from "../../../services/bookLists/find-visible-list";
import { reorderedPositions } from "../../../utils/list-positions";
import { UpdateBookListItemInput } from "../../inputs/update/book/update-book-list-item-input";
import { CreateBookListInput } from "../../inputs/create/book/create-book-list-input";
import { UpdateBookListInput } from "../../inputs/update/book/update-book-list-input";

export const MAX_LISTS_PER_USER = 50;
export const MAX_ITEMS_PER_LIST = 200;
/** Listes montrées sur la fiche d'un livre, et taille minimale de chacune. */
const BOOK_PAGE_LISTS = 6;
const BOOK_PAGE_MIN_ITEMS = 2;

/** Nom sans espaces de bord ; vide → 400 (class-validator ne voit pas les espaces). */
function cleanName(value: string): string {
    const name = value.trim();
    if (!name) throw new AppError("List name is required", 400);
    return name;
}

/** Description facultative : `""` (ou espaces) vaut « non renseignée ». */
function cleanDescription(value: string | null | undefined): string | null {
    const description = value?.trim();
    return description ? description : null;
}

const notFound = () =>
    new AppError("Book list not found", 404, "NotFoundError");

/** Résultat du dialogue « Ajouter à une liste » : mes listes à jour et l'XP gagnée. */
@ObjectType()
export class SetBookInListsResult {
    @Field(() => [BookList])
    lists!: BookList[];

    @Field(() => Int)
    xpGained!: number;
}

/**
 * Verrouille la ligne du lecteur jusqu'à la fin de la transaction : ses
 * modifications de listes (création, ajout, retrait, ordre) passent l'une
 * après l'autre, sans doublon, position répétée ni plafond dépassé.
 */
async function lockReader(manager: EntityManager, userId: string) {
    await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: "pessimistic_write" },
    });
}

/** Fait remonter la liste en tête de « modifiées récemment ». */
async function touchList(manager: EntityManager, listId: string) {
    await manager.update(BookList, { id: listId }, { updatedAt: new Date() });
}

async function ownerOf(list: BookList): Promise<User> {
    if (list.user) return list.user;
    const loaded = await BookList.findOne({
        where: { id: list.id },
        relations: { user: true },
    });
    if (!loaded) throw notFound();
    list.user = loaded.user;
    return list.user;
}

/** Mes listes, dernières modifiées d'abord (au plus 50, plafond par lecteur). */
function findMyLists(userId: string): Promise<BookList[]> {
    return BookList.find({
        where: { user: { id: userId } },
        relations: { user: true },
        order: { updatedAt: "DESC", id: "ASC" },
        take: MAX_LISTS_PER_USER,
    });
}

@Resolver(() => BookList)
export class BookListsResolver {
    @Query(() => BookList)
    async bookList(
        @Arg("id", () => ID) id: string,
        @Ctx() context: Context,
    ): Promise<BookList> {
        return findVisibleList(id, await getCurrentUser(context));
    }

    @Query(() => BookListItemsResult)
    async bookListItems(
        @Arg("listId", () => ID) listId: string,
        @Arg("page", () => Int, { defaultValue: 1 }) page: number,
        @Arg("limit", () => Int, { defaultValue: 24 }) limit: number,
        @Ctx() context: Context,
    ): Promise<BookListItemsResult> {
        await findVisibleList(listId, await getCurrentUser(context));
        // Une liste est bornée (200 livres) : son propriétaire la charge en
        // entier, car le réordonnancement porte sur l'ordre complet.
        page = clampPagination(page, 1).page;
        limit = Math.min(
            Math.max(1, Math.floor(limit) || 1),
            MAX_ITEMS_PER_LIST,
        );
        const [items, total] = await BookListItem.createQueryBuilder("item")
            .leftJoinAndSelect("item.book", "book")
            .leftJoinAndSelect("book.author", "author")
            .leftJoinAndSelect("book.category", "category")
            .where("item.listId = :listId", { listId })
            .orderBy("item.position", "ASC")
            .addOrderBy("item.id", "ASC")
            .offset((page - 1) * limit)
            .limit(limit)
            .getManyAndCount();
        return { items, total };
    }

    /** Mes listes (au plus 50), pour la bibliothèque et le dialogue d'ajout. */
    @Authorized()
    @Query(() => [BookList])
    async myBookLists(@Ctx() context: Context): Promise<BookList[]> {
        const user = await requireUser(context);
        return findMyLists(user.id);
    }

    @Query(() => BookListsResult)
    async userBookLists(
        @Arg("userId", () => ID) userId: string,
        @Arg("page", () => Int, { defaultValue: 1 }) page: number,
        @Arg("limit", () => Int, { defaultValue: 12 }) limit: number,
        @Ctx() context: Context,
    ): Promise<BookListsResult> {
        const viewer = await getCurrentUser(context);
        ({ page, limit } = clampPagination(page, limit));
        const qb = BookList.createQueryBuilder("list").leftJoinAndSelect(
            "list.user",
            "user",
        );
        andWhereVisible(
            qb,
            bookListVisibility(viewer, "list"),
            moderationVisibility(viewer, "list"),
        );
        const [items, total] = await qb
            .andWhere("list.userId = :userId", { userId })
            .orderBy("list.updatedAt", "DESC")
            .addOrderBy("list.id", "ASC")
            .offset((page - 1) * limit)
            .limit(limit)
            .getManyAndCount();
        return { items, total };
    }

    /**
     * Vitrine de la fiche livre : listes publiques (même pour l'admin) qui
     * contiennent le livre et comptent au moins deux livres.
     */
    @Query(() => [BookList])
    async bookListsForBook(
        @Arg("bookId", () => ID) bookId: string,
        @Arg("limit", () => Int, { defaultValue: BOOK_PAGE_LISTS })
        limit: number,
    ): Promise<BookList[]> {
        return BookList.createQueryBuilder("list")
            .leftJoinAndSelect("list.user", "user")
            .andWhere("list.isPrivate = false")
            .andWhere(notModerated("list"))
            .andWhere(
                `EXISTS (SELECT 1 FROM "book_list_item" "bi" WHERE "bi"."listId" = "list"."id" AND "bi"."bookId" = :bookId)`,
                { bookId },
            )
            .andWhere(
                `(SELECT COUNT(*) FROM "book_list_item" "bc" WHERE "bc"."listId" = "list"."id") >= :minItems`,
                { minItems: BOOK_PAGE_MIN_ITEMS },
            )
            .orderBy("list.updatedAt", "DESC")
            .addOrderBy("list.id", "ASC")
            .limit(Math.min(Math.max(limit, 1), BOOK_PAGE_LISTS))
            .getMany();
    }

    @FieldResolver(() => Int)
    itemCount(
        @Root() list: BookList,
        @Ctx() context: Context,
    ): Promise<number> {
        return context.loaders.bookListItemCount.load(list.id);
    }

    /** Trois premiers livres, pour la mosaïque et les vignettes. */
    @FieldResolver(() => [Book])
    previewBooks(
        @Root() list: BookList,
        @Ctx() context: Context,
    ): Promise<Book[]> {
        return context.loaders.bookListPreviewBooks.load(list.id);
    }

    /** Profil public du propriétaire (mêmes champs protégés que partout). */
    @FieldResolver(() => User)
    owner(@Root() list: BookList): Promise<User> {
        return ownerOf(list);
    }

    @FieldResolver(() => Boolean)
    async isMine(
        @Root() list: BookList,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const viewer = await getCurrentUser(context);
        return !!viewer && viewer.id === (await ownerOf(list)).id;
    }

    /** Pour le dialogue d'ajout : la liste contient-elle ce livre ? */
    @FieldResolver(() => Boolean)
    containsBook(
        @Root() list: BookList,
        @Arg("bookId", () => ID) bookId: string,
        @Ctx() context: Context,
    ): Promise<boolean> {
        return context.loaders.bookListContains.load(`${list.id}|${bookId}`);
    }

    @Authorized()
    @Mutation(() => BookList)
    async createBookList(
        @Arg("input", () => CreateBookListInput) input: CreateBookListInput,
        @Ctx() context: Context,
    ): Promise<BookList> {
        const user = await requireUser(context);
        enforceRateLimit("createBookList", context.ip);

        const name = cleanName(input.name);
        const list = await dataSource.transaction(async (manager) => {
            await lockReader(manager, user.id);
            const count = await manager.count(BookList, {
                where: { user: { id: user.id } },
            });
            if (count >= MAX_LISTS_PER_USER) {
                throw new AppError(
                    `A reader can have at most ${MAX_LISTS_PER_USER} lists`,
                    400,
                ).withCode("BOOK_LIST_LIMIT");
            }
            const created = new BookList();
            created.user = user;
            created.name = name;
            created.description = cleanDescription(input.description);
            created.isPrivate = input.isPrivate ?? true;
            return manager.save(created);
        });
        // Une liste neuve est vide : rien à publier ni d'XP à accorder.
        list.xpGained = 0;
        return list;
    }

    @Authorized()
    @Mutation(() => BookList)
    async updateBookList(
        @Arg("id", () => ID) id: string,
        @Arg("input", () => UpdateBookListInput) input: UpdateBookListInput,
        @Ctx() context: Context,
    ): Promise<BookList> {
        const user = await requireUser(context);
        const list = await BookList.findOne({
            where: { id, user: { id: user.id } },
            relations: { user: true },
        });
        if (!list) throw notFound();

        if (input.name !== undefined && input.name !== null) {
            list.name = cleanName(input.name);
        }
        if (input.description !== undefined) {
            list.description = cleanDescription(input.description);
        }
        if (input.isPrivate != null) list.isPrivate = input.isPrivate;
        await list.save();

        list.xpGained = await syncBookListPublication(list.id);
        return list;
    }

    @Authorized()
    @Mutation(() => Boolean)
    async deleteBookList(
        @Arg("id", () => ID) id: string,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const user = await requireUser(context);
        const list = await BookList.findOne({
            where: { id },
            relations: { user: true },
        });
        // Une liste privée d'un autre n'existe pas pour le visiteur : 404.
        if (!list || !canViewBookList(user, list)) throw notFound();
        if (!isOwnerOrAdmin(list.user.id, user)) {
            throw new AppError("Forbidden", 403, "ForbiddenError");
        }

        await list.remove();
        await removeBookListSharedAction(id);
        return true;
    }

    @Authorized()
    @Mutation(() => SetBookInListsResult)
    async setBookInLists(
        @Arg("bookId", () => ID) bookId: string,
        @Arg("listIds", () => [ID]) listIds: string[],
        @Ctx() context: Context,
    ): Promise<SetBookInListsResult> {
        const user = await requireUser(context);
        enforceRateLimit("setBookInLists", context.ip);

        const book = await Book.findOne({ where: { id: bookId } });
        if (!book) throw new AppError("Book not found", 404, "NotFoundError");
        const wanted = new Set(listIds);

        const changed = await dataSource.transaction(async (manager) => {
            await lockReader(manager, user.id);
            const myLists = await manager.find(BookList, {
                where: { user: { id: user.id } },
            });
            const mine = new Map(myLists.map((list) => [list.id, list]));
            // Une seule liste d'autrui (ou inexistante) annule tout l'appel.
            if ([...wanted].some((id) => !mine.has(id))) throw notFound();

            const present = await manager.find(BookListItem, {
                where: {
                    book: { id: bookId },
                    list: { user: { id: user.id } },
                },
                relations: { list: true },
            });
            const presentIn = new Set(present.map((item) => item.list.id));
            const touched: string[] = [];

            for (const listId of wanted) {
                if (presentIn.has(listId)) continue;
                const count = await manager.count(BookListItem, {
                    where: { list: { id: listId } },
                });
                if (count >= MAX_ITEMS_PER_LIST) {
                    throw new AppError(
                        `A list can hold at most ${MAX_ITEMS_PER_LIST} books`,
                        400,
                    ).withCode("BOOK_LIST_FULL");
                }
                const item = new BookListItem();
                item.list = mine.get(listId)!;
                item.book = book;
                item.position = count;
                item.note = null;
                await manager.save(item);
                touched.push(listId);
            }

            for (const item of present) {
                if (wanted.has(item.list.id)) continue;
                await manager.remove(item);
                await compactBookListPositions(item.list.id, manager);
                touched.push(item.list.id);
            }

            for (const listId of touched) await touchList(manager, listId);
            return touched;
        });

        let xpGained = 0;
        for (const listId of changed) {
            xpGained += await syncBookListPublication(listId);
        }
        return { lists: await findMyLists(user.id), xpGained };
    }

    @Authorized()
    @Mutation(() => BookListItem)
    async updateBookListItem(
        @Arg("itemId", () => ID) itemId: string,
        @Arg("input", () => UpdateBookListItemInput)
        input: UpdateBookListItemInput,
        @Ctx() context: Context,
    ): Promise<BookListItem> {
        const user = await requireUser(context);
        const item = await findMyItem(itemId, user.id);
        const note = input.note?.trim();
        item.note = note ? note : null;
        await item.save();
        await BookList.update({ id: item.list.id }, { updatedAt: new Date() });
        // Le mot ne figure pas dans l'annonce du fil : rien à resynchroniser.
        return item;
    }

    @Authorized()
    @Mutation(() => Boolean)
    async removeBookListItem(
        @Arg("itemId", () => ID) itemId: string,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const user = await requireUser(context);
        const item = await findMyItem(itemId, user.id);
        const listId = item.list.id;

        await dataSource.transaction(async (manager) => {
            await lockReader(manager, user.id);
            await manager.remove(item);
            await compactBookListPositions(listId, manager);
            await touchList(manager, listId);
        });
        await syncBookListPublication(listId);
        return true;
    }

    @Authorized()
    @Mutation(() => Boolean)
    async reorderBookList(
        @Arg("listId", () => ID) listId: string,
        @Arg("itemIds", () => [ID]) itemIds: string[],
        @Ctx() context: Context,
    ): Promise<boolean> {
        const user = await requireUser(context);
        const list = await BookList.findOne({
            where: { id: listId, user: { id: user.id } },
        });
        if (!list) throw notFound();

        await dataSource.transaction(async (manager) => {
            await lockReader(manager, user.id);
            const items = await manager.find(BookListItem, {
                where: { list: { id: listId } },
            });
            const positions = reorderedPositions(
                items.map((item) => item.id),
                itemIds,
            );
            if (!positions) {
                throw new AppError(
                    "The list changed meanwhile, reload it and try again",
                    400,
                );
            }
            items.forEach((item) => {
                item.position = positions.get(item.id)!;
            });
            await manager.save(items);
            await touchList(manager, listId);
        });
        // L'annonce du fil cite les trois premiers livres.
        await syncBookListPublication(listId);
        return true;
    }
}

/** Élément d'une de mes listes ; celui de la liste d'un autre → 404. */
async function findMyItem(
    itemId: string,
    userId: string,
): Promise<BookListItem> {
    const item = await BookListItem.findOne({
        where: { id: itemId, list: { user: { id: userId } } },
        relations: { list: true },
    });
    if (!item) {
        throw new AppError("Book list item not found", 404, "NotFoundError");
    }
    return item;
}

@Resolver(() => BookListItem)
export class BookListItemResolver {
    @FieldResolver(() => Book)
    async book(@Root() item: BookListItem): Promise<Book> {
        if (item.book) return item.book;
        const loaded = await BookListItem.findOne({
            where: { id: item.id },
            relations: { book: true },
        });
        if (!loaded) {
            throw new AppError(
                "Book list item not found",
                404,
                "NotFoundError",
            );
        }
        return loaded.book;
    }
}
