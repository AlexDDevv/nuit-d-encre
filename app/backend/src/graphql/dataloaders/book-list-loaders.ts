import { In } from "typeorm";
import { Book } from "../../database/entities/book/book";
import { batchCountBy } from "./book-aggregate-loaders";
import { BookListItem } from "../../database/entities/book/book-list-item";

/** Nombre de livres de chaque liste, en une requête pour la page. */
export function batchBookListItemCount(
    listIds: readonly string[],
): Promise<number[]> {
    return batchCountBy(BookListItem, "listId", listIds);
}

/** Livres montrés en vignette par liste : les trois premiers, dans l'ordre. */
export const PREVIEW_BOOKS = 3;

/**
 * Trois premiers livres de chaque liste, dans l'ordre, avec leur auteur pour
 * la couverture de repli. Le rang se compte (sous-requête) plutôt que de
 * supposer des positions 0…n-1 : un trou ne fait pas disparaître de vignette.
 */
export async function batchBookListPreviewBooks(
    listIds: readonly string[],
): Promise<Book[][]> {
    const items = await BookListItem.createQueryBuilder("item")
        .innerJoinAndSelect("item.list", "list")
        .innerJoinAndSelect("item.book", "book")
        .leftJoinAndSelect("book.author", "author")
        .where("list.id IN (:...listIds)", { listIds })
        .andWhere(
            `(SELECT COUNT(*) FROM "book_list_item" "prev"
              WHERE "prev"."listId" = "item"."listId"
                AND ("prev"."position" < "item"."position"
                     OR ("prev"."position" = "item"."position" AND "prev"."id" < "item"."id"))) < :preview`,
            { preview: PREVIEW_BOOKS },
        )
        .orderBy("item.position", "ASC")
        .addOrderBy("item.id", "ASC")
        .getMany();
    const byList = new Map<string, Book[]>();
    for (const item of items) {
        const books = byList.get(item.list.id) ?? [];
        books.push(item.book);
        byList.set(item.list.id, books);
    }
    return listIds.map((id) => byList.get(id) ?? []);
}

/** Clé « listId|bookId » : la liste contient-elle ce livre ? */
export async function batchBookListContains(
    keys: readonly string[],
): Promise<boolean[]> {
    const pairs = keys.map((key) => key.split("|") as [string, string]);
    const items = await BookListItem.find({
        where: {
            list: { id: In(pairs.map(([listId]) => listId)) },
            book: { id: In(pairs.map(([, bookId]) => bookId)) },
        },
        relations: { list: true, book: true },
    });
    const present = new Set(
        items.map((item) => `${item.list.id}|${item.book.id}`),
    );
    return keys.map((key) => present.has(key));
}
