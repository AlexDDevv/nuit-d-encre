import {
    Arg,
    Authorized,
    Ctx,
    Field,
    ID,
    Int,
    Mutation,
    ObjectType,
    Resolver,
} from "type-graphql";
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
import { requireUser } from "../../../utils/current-user";
import { canViewBookList } from "../../../utils/visibility";
import { reorderedPositions } from "../../../utils/list-positions";
import { UpdateBookListItemInput } from "../../inputs/update/book/update-book-list-item-input";
import { CreateBookListInput } from "../../inputs/create/book/create-book-list-input";
import { UpdateBookListInput } from "../../inputs/update/book/update-book-list-input";

export const MAX_LISTS_PER_USER = 50;
export const MAX_ITEMS_PER_LIST = 200;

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

/** Renumérote les livres restants d'une liste de 0 à n-1, dans leur ordre. */
async function compactPositions(
    manager: EntityManager,
    listId: string,
): Promise<void> {
    const rest = await manager.find(BookListItem, {
        where: { list: { id: listId } },
        order: { position: "ASC", id: "ASC" },
    });
    const moved = rest.filter((item, index) => item.position !== index);
    moved.forEach((item) => {
        item.position = rest.indexOf(item);
    });
    if (moved.length > 0) await manager.save(moved);
}

/** Fait remonter la liste en tête de « modifiées récemment ». */
async function touchList(manager: EntityManager, listId: string) {
    await manager.update(BookList, { id: listId }, { updatedAt: new Date() });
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
    @Authorized()
    @Mutation(() => BookList)
    async createBookList(
        @Arg("input", () => CreateBookListInput) input: CreateBookListInput,
        @Ctx() context: Context,
    ): Promise<BookList> {
        const user = await requireUser(context);
        enforceRateLimit("createBookList", context.ip);

        const name = cleanName(input.name);
        const count = await BookList.count({
            where: { user: { id: user.id } },
        });
        if (count >= MAX_LISTS_PER_USER) {
            throw new AppError(
                `A reader can have at most ${MAX_LISTS_PER_USER} lists`,
                400,
            );
        }

        const list = new BookList();
        list.user = user;
        list.name = name;
        list.description = cleanDescription(input.description);
        list.isPrivate = input.isPrivate ?? true;
        await list.save();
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
                    );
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
                await compactPositions(manager, item.list.id);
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
            await manager.remove(item);
            await compactPositions(manager, listId);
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
