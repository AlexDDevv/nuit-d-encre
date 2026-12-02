import { Arg, Authorized, Ctx, ID, Mutation, Resolver } from "type-graphql";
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
}
