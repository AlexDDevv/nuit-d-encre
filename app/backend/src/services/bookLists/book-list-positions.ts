import { EntityManager } from "typeorm";
import { dataSource } from "../../database/config/datasource";
import { BookListItem } from "../../database/entities/book/book-list-item";

/** Renumérote les livres d'une liste de 0 à n-1, dans leur ordre actuel. */
export async function compactBookListPositions(
    listId: string,
    manager: EntityManager = dataSource.manager,
): Promise<void> {
    const items = await manager.find(BookListItem, {
        where: { list: { id: listId } },
        order: { position: "ASC", id: "ASC" },
    });
    const moved = items.filter((item, index) => item.position !== index);
    moved.forEach((item) => {
        item.position = items.indexOf(item);
    });
    if (moved.length > 0) await manager.save(moved);
}
