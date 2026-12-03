import { In, LessThan } from "typeorm";
import { Book } from "../../database/entities/book/book";
import { BookListItem } from "../../database/entities/book/book-list-item";

/** Nombre de livres de chaque liste, en une requête pour la page. */
export async function batchBookListItemCount(
    listIds: readonly string[],
): Promise<number[]> {
    const raw = await BookListItem.createQueryBuilder("item")
        .select('"item"."listId"', "listId")
        .addSelect("COUNT(*)", "count")
        .where('"item"."listId" IN (:...listIds)', { listIds })
        .groupBy('"item"."listId"')
        .getRawMany<{ listId: string; count: string }>();
    const byList = new Map(raw.map((r) => [r.listId, Number(r.count)]));
    return listIds.map((id) => byList.get(id) ?? 0);
}

/** Livres montrés en vignette par liste : les trois premiers, dans l'ordre. */
export const PREVIEW_BOOKS = 3;

/**
 * Trois premiers livres de chaque liste (positions 0 à 2, contiguës par
 * construction), avec leur auteur pour la couverture de repli.
 */
export async function batchBookListPreviewBooks(
    listIds: readonly string[],
): Promise<Book[][]> {
    const items = await BookListItem.find({
        where: {
            list: { id: In([...listIds]) },
            position: LessThan(PREVIEW_BOOKS),
        },
        relations: { list: true, book: { author: true } },
        order: { position: "ASC" },
    });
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
