import { BookSearchResult } from "../../graphql/types/book-search-result";

/**
 * Fiche d'un ISBN fusionnée champ par champ : Open Library d'abord, Google
 * Books pour ce qui lui manque. Open Library ne donne jamais de résumé ni de
 * nombre de pages, et n'a pas toujours de couverture. La prévisualisation et
 * l'import partagent cette fusion, pour que l'import enregistre ce que la
 * prévisualisation a montré.
 */
export function mergeIsbnLookup(
    ol: BookSearchResult | null,
    gb: BookSearchResult | null,
    isbn13: string,
): BookSearchResult | null {
    const title = ol?.title ?? gb?.title;
    if (!title) return null;

    const subjects = [...(ol?.subjects ?? []), ...(gb?.subjects ?? [])];

    return {
        title,
        author: ol?.author ?? gb?.author,
        isbn13: ol?.isbn13 ?? gb?.isbn13 ?? isbn13,
        year: ol?.year ?? gb?.year,
        publisher: ol?.publisher ?? gb?.publisher,
        language: ol?.language ?? gb?.language,
        coverUrl: ol?.coverUrl ?? gb?.coverUrl,
        description: ol?.description ?? gb?.description,
        pageCount: ol?.pageCount ?? gb?.pageCount,
        subjects: subjects.length > 0 ? subjects : undefined,
        source: ol?.source ?? gb?.source,
        isInDatabase: false,
    };
}
