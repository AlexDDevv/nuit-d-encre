import { ObjectLiteral, SelectQueryBuilder } from "typeorm";

export type BookFilters = {
    categoryIds?: string[] | null;
    format?: string[] | null;
    language?: string | null;
};

/**
 * Filtres communs au catalogue et à la bibliothèque : catégories, formats,
 * langue (sans accents ni casse). La requête doit joindre `book` et
 * `book.category`.
 */
export function andWhereBookFilters<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    { categoryIds, format, language }: BookFilters,
): SelectQueryBuilder<T> {
    if (categoryIds && categoryIds.length > 0) {
        qb.andWhere("book.category.id IN (:...categoryIds)", { categoryIds });
    }
    if (format && format.length > 0) {
        qb.andWhere("book.format IN (:...format)", { format });
    }
    if (language?.trim()) {
        qb.andWhere("unaccent(book.language) ILIKE unaccent(:language)", {
            language: `%${language.trim()}%`,
        });
    }
    return qb;
}
