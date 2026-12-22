import { BookSearchResult } from "../../graphql/types/book-search-result";
import { OpenLibrarySearchResponse, OpenLibraryWork } from "../../types/types";
import { isFrenchIsbn13, pickPreferredIsbn13 } from "../../utils/isbn";
import { logger } from "../../utils/logger";

const BASE_URL = "https://openlibrary.org";
const FIELDS =
    "title,author_name,isbn,publisher,first_publish_year,language,number_of_pages_median,cover_i";
/** Une œuvre porte des centaines d'étiquettes : demandées pour un seul livre. */
const ISBN_FIELDS = `${FIELDS},subject`;

// Open Library uses ISO 639-2 codes; normalize to ISO 639-1
export const OPEN_LIBRARY_LANGUAGES: Record<string, string> = {
    eng: "en",
    fre: "fr",
    spa: "es",
    deu: "de",
    ita: "it",
    por: "pt",
    nld: "nl",
    rus: "ru",
    jpn: "ja",
    zho: "zh",
    ara: "ar",
};

/**
 * Une œuvre Open Library regroupe toutes ses éditions : `language` liste les
 * langues de toutes, et `isbn` leurs ISBN. On retient une édition
 * francophone si elle existe ; la langue n'est annoncée que si elle est sûre
 * (édition francophone, ou œuvre en une seule langue).
 */
export function normalizeOpenLibraryWork(
    work: OpenLibraryWork,
): BookSearchResult | null {
    const isbn13 = pickPreferredIsbn13(work.isbn ?? []);
    if (!isbn13) return null;

    const languages = work.language ?? [];
    let language: string | undefined;
    if (isFrenchIsbn13(isbn13)) language = "fr";
    else if (languages.length === 1)
        language = OPEN_LIBRARY_LANGUAGES[languages[0]] ?? languages[0];

    return {
        title: work.title,
        author: work.author_name?.[0],
        isbn13,
        year: work.first_publish_year,
        publisher: work.publisher?.[0],
        language,
        coverUrl: work.cover_i
            ? `https://covers.openlibrary.org/b/id/${work.cover_i}-M.jpg`
            : undefined,
        subjects: work.subject,
        isInDatabase: false,
        source: "open_library",
    };
}

export class OpenLibraryService {
    async search(
        query: string,
        limit: number,
        signal: AbortSignal,
    ): Promise<BookSearchResult[]> {
        try {
            const url = `${BASE_URL}/search.json?q=${encodeURIComponent(query)}&limit=${limit}&fields=${FIELDS}`;
            const res = await fetch(url, { signal });
            if (!res.ok) {
                logger.warn(
                    { query, status: res.status },
                    "Open Library : recherche refusée",
                );
                return [];
            }
            const data: OpenLibrarySearchResponse = await res.json();
            return data.docs
                .map(normalizeOpenLibraryWork)
                .filter((r): r is BookSearchResult => r !== null);
        } catch (error) {
            if (signal.aborted) {
                logger.warn({ query }, "Open Library : recherche expirée");
            } else {
                logger.warn(
                    { err: error, query },
                    "Open Library : recherche en échec",
                );
            }
            return [];
        }
    }

    async findByIsbn(isbn13: string): Promise<BookSearchResult | null> {
        try {
            const url = `${BASE_URL}/search.json?isbn=${encodeURIComponent(isbn13)}&fields=${ISBN_FIELDS}`;
            const res = await fetch(url);
            if (!res.ok) return null;
            const data: OpenLibrarySearchResponse = await res.json();
            const work = data.docs[0];
            if (!work) return null;
            return normalizeOpenLibraryWork(work);
        } catch (error) {
            logger.warn(
                { err: error, isbn13 },
                "Open Library : recherche par ISBN en échec",
            );
            return null;
        }
    }
}
