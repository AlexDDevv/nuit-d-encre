import { BookList } from "../../database/entities/book/book-list";
import { BookListItem } from "../../database/entities/book/book-list-item";
import { UserActions } from "../../database/entities/user/user-actions";
import { UserActionType } from "../../types/types";
import { ActionXPMap } from "../../utils/actionsXpMap";
import { xpKeys } from "../../utils/xp-keys";
import { grantXpService } from "../grind/grant-xp-service";

/** Nombre de livres à partir duquel une liste publique est annoncée. */
export const PUBLICATION_MIN_ITEMS = 3;

const sharedActionWhere = (listId: string) => ({
    type: UserActionType.BOOK_LIST_SHARED,
    targetId: listId,
});

/**
 * Aligne le fil sur la liste : une action `BOOK_LIST_SHARED` (0 XP) existe si
 * et seulement si la liste est publique et compte au moins trois livres. Sa
 * date reste celle de la première publication (`BookList.publishedAt`), même
 * après un passage en privé. Au premier franchissement du
 * seuil, le lecteur reçoit l'XP de première liste publique, une seule fois
 * (clé constante). Renvoie l'XP accordée par cet appel.
 */
export async function syncBookListPublication(listId: string): Promise<number> {
    const list = await BookList.findOne({
        where: { id: listId },
        relations: { user: true },
    });
    if (!list) {
        await removeBookListSharedAction(listId);
        return 0;
    }

    const itemCount = await BookListItem.count({
        where: { list: { id: listId } },
    });
    if (list.isPrivate || itemCount < PUBLICATION_MIN_ITEMS) {
        await removeBookListSharedAction(listId);
        return 0;
    }

    const firstItems = await BookListItem.find({
        where: { list: { id: listId } },
        relations: { book: true },
        order: { position: "ASC", id: "ASC" },
        take: PUBLICATION_MIN_ITEMS,
    });

    const where = sharedActionWhere(listId);
    const existing = await UserActions.findOne({ where });
    // Première publication : sa date reste celle de l'annonce, même après un
    // passage en privé (action retirée) puis une republication.
    if (!list.publishedAt) {
        list.publishedAt = existing?.createdAt ?? new Date();
        await list.save();
    }

    const action = existing ?? new UserActions();
    action.createdAt = list.publishedAt;
    action.user = list.user;
    action.type = UserActionType.BOOK_LIST_SHARED;
    action.xp = 0;
    action.targetId = list.id;
    action.metadata = JSON.stringify({
        name: list.name,
        itemCount,
        books: firstItems.map((item) => ({
            id: item.book.id,
            title: item.book.title,
        })),
    });
    await action.save();

    const granted = await grantXpService(
        list.user,
        UserActionType.BOOK_LIST_PUBLISHED,
        { xpKey: xpKeys.firstPublicList(), targetId: list.id },
    );
    return granted ? ActionXPMap[UserActionType.BOOK_LIST_PUBLISHED] : 0;
}

/** Retire du fil l'annonce d'une liste (supprimée ou dépubliée). */
export async function removeBookListSharedAction(
    listId: string,
): Promise<void> {
    await UserActions.delete(sharedActionWhere(listId));
}
