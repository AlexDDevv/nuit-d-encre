import { SelectQueryBuilder } from "typeorm";
import { Book } from "../../database/entities/book/book";
import { FALLBACK_CATEGORY_NAME } from "../books/imported-book";

export const SIMILAR_BOOKS_LIMIT = 12;

/** Sous-requête : nombre de recommandations du livre `alias`. */
export const RECOMMENDATION_COUNT_SQL = (alias: string) =>
    `(SELECT COUNT(*) FROM "book_recommendation" "br" WHERE "br"."bookId" = "${alias}"."id")`;

/**
 * Pour un lecteur connecté, ce qui n'est pas encore dans sa bibliothèque passe
 * en tête (`inLibrary` à 0 avant 1). Sans lecteur, rien n'est ajouté.
 */
export function orderNotInLibraryFirst<T extends object>(
    qb: SelectQueryBuilder<T>,
    inLibrarySql: string,
    viewerId: string | null,
): SelectQueryBuilder<T> {
    if (!viewerId) return qb;
    return qb
        .addSelect(`CASE WHEN ${inLibrarySql} THEN 1 ELSE 0 END`, "in_library")
        .setParameter("viewerId", viewerId)
        .addOrderBy("in_library", "ASC");
}

/**
 * Livres de la même catégorie que `bookId`, hors le livre et les livres de son
 * auteur (déjà dans « Du même auteur »). Rien pour une catégorie « Autre » ou
 * absente. Tri : hors bibliothèque du lecteur d'abord, puis recommandations,
 * note moyenne (sans critique en dernier), id.
 */
export async function findSimilarBooks(
    bookId: string,
    viewerId: string | null,
    limit: number,
): Promise<Book[]> {
    const book = await Book.findOne({
        where: { id: bookId },
        relations: { category: true, author: true },
    });
    if (!book?.category || book.category.name === FALLBACK_CATEGORY_NAME)
        return [];

    const qb = Book.createQueryBuilder("book")
        .leftJoinAndSelect("book.author", "author")
        .leftJoinAndSelect("book.category", "category")
        .where("category.id = :categoryId", { categoryId: book.category.id })
        .andWhere("book.id <> :bookId", { bookId: book.id })
        .andWhere("author.id <> :authorId", { authorId: book.author.id })
        .addSelect(RECOMMENDATION_COUNT_SQL("book"), "reco_count")
        .addSelect(
            `(SELECT AVG("rv"."rating") FROM "book_review" "rv" WHERE "rv"."bookId" = "book"."id" AND "rv"."moderatedAt" IS NULL)`,
            "avg_rating",
        );

    return orderNotInLibraryFirst(
        qb,
        `EXISTS (SELECT 1 FROM "user_book" "ub" WHERE "ub"."bookId" = "book"."id" AND "ub"."userId" = :viewerId)`,
        viewerId,
    )
        .addOrderBy("reco_count", "DESC")
        .addOrderBy("avg_rating", "DESC", "NULLS LAST")
        .addOrderBy("book.id", "ASC")
        .limit(limit)
        .getMany();
}
