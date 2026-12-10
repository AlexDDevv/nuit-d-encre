import { Author } from "../../database/entities/author/author";
import { Book } from "../../database/entities/book/book";
import { pickDominantCategory } from "./dominant-category";
import { orderNotInLibraryFirst } from "./similar-books";

export const SIMILAR_AUTHORS_LIMIT = 8;

/**
 * Auteurs qui écrivent dans la catégorie dominante de `authorId` (« Autre »
 * exclue), lui excepté. Tri : auteurs dont le lecteur n'a encore aucun livre
 * d'abord, puis recommandations reçues par leurs livres de la catégorie,
 * nombre de ces livres, id.
 */
export async function findSimilarAuthors(
    authorId: string,
    viewerId: string | null,
    limit: number,
): Promise<Author[]> {
    const counts = await Book.createQueryBuilder("book")
        .innerJoin("book.category", "category")
        .select("category.id", "categoryId")
        .addSelect("category.name", "name")
        .addSelect("COUNT(*)::int", "count")
        .where(`"book"."authorId" = :authorId`, { authorId })
        .groupBy("category.id")
        .addGroupBy("category.name")
        .getRawMany<{ categoryId: string; name: string; count: number }>();

    const categoryId = pickDominantCategory(counts);
    if (!categoryId) return [];

    const inCategory = (alias: string) =>
        `FROM "book" "${alias}" WHERE "${alias}"."authorId" = "author"."id" AND "${alias}"."categoryId" = :categoryId`;

    const qb = Author.createQueryBuilder("author")
        .where("author.id <> :authorId", { authorId })
        .andWhere(`EXISTS (SELECT 1 ${inCategory("cb")})`)
        .setParameter("categoryId", categoryId)
        .addSelect(
            `(SELECT COUNT(*) FROM "book_recommendation" "br" INNER JOIN "book" "rb" ON "rb"."id" = "br"."bookId" WHERE "rb"."authorId" = "author"."id" AND "rb"."categoryId" = :categoryId)`,
            "reco_count",
        )
        .addSelect(`(SELECT COUNT(*) ${inCategory("nb")})`, "book_count");

    return orderNotInLibraryFirst(
        qb,
        `EXISTS (SELECT 1 FROM "user_book" "ub" INNER JOIN "book" "lb" ON "lb"."id" = "ub"."bookId" WHERE "lb"."authorId" = "author"."id" AND "ub"."userId" = :viewerId)`,
        viewerId,
    )
        .addOrderBy("reco_count", "DESC")
        .addOrderBy("book_count", "DESC")
        .addOrderBy("author.id", "ASC")
        .limit(limit)
        .getMany();
}
