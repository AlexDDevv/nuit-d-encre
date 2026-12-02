import { BookList } from "../../database/entities/book/book-list";
import { User } from "../../database/entities/user/user";
import { AppError } from "../../middlewares/error-handler";
import { canViewBookList } from "../../utils/visibility";

/** Liste lisible par le visiteur ; privée d'un autre ou absente → 404. */
export async function findVisibleList(
    id: string,
    viewer: User | null,
): Promise<BookList> {
    const list = await BookList.findOne({
        where: { id },
        relations: { user: true },
    });
    if (!list || !canViewBookList(viewer, list)) {
        throw new AppError("Book list not found", 404, "NotFoundError");
    }
    return list;
}
