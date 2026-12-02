import { In } from "typeorm";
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

/** Jusqu'à trois couvertures (dans l'ordre de la liste) pour la mosaïque. */
export async function batchBookListPreviewCovers(
    listIds: readonly string[],
): Promise<string[][]> {
    const raw = await BookListItem.createQueryBuilder("item")
        .innerJoin("item.book", "book")
        .select('"item"."listId"', "listId")
        .addSelect('"book"."coverUrl"', "coverUrl")
        .where('"item"."listId" IN (:...listIds)', { listIds })
        .andWhere('"book"."coverUrl" IS NOT NULL')
        .andWhere(`"book"."coverUrl" <> ''`)
        .orderBy('"item"."position"', "ASC")
        .getRawMany<{ listId: string; coverUrl: string }>();
    const byList = new Map<string, string[]>();
    for (const row of raw) {
        const covers = byList.get(row.listId) ?? [];
        if (covers.length < 3) covers.push(row.coverUrl);
        byList.set(row.listId, covers);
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
