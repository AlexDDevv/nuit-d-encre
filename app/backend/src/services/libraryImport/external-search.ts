import { LibraryImportRow } from "../../database/entities/libraryImport/library-import-row";
import { BookSearchResult } from "../../graphql/types/book-search-result";
import { LibraryImportRowState } from "../../types/library-import";
import { isEnglishIsbn13, isFrenchIsbn13 } from "../../utils/isbn";
import { CatalogueUnavailableError } from "../books/catalogue-unavailable";

/** ISBN demandés à Open Library en une requête. */
export const ISBN_BATCH_SIZE = 20;

/**
 * Catalogues interrogés par l'import. Ils lèvent `CatalogueUnavailableError`
 * quand ils n'ont pas pu répondre ; « inconnu » est une réponse.
 */
export interface ImportCatalogues {
    openLibrary: {
        isAvailable(): boolean;
        /** Livres connus, par ISBN demandé. */
        findByIsbns(isbns: string[]): Promise<Map<string, BookSearchResult>>;
        /** Même titre et même auteur, avec un ISBN. */
        findByWork(row: LibraryImportRow): Promise<BookSearchResult | null>;
    };
    /** Null sans clé d'API : le quota anonyme est trop souvent épuisé. */
    google: {
        isAvailable(): boolean;
        find(row: LibraryImportRow): Promise<BookSearchResult | null>;
    } | null;
}

/** Fiche à créer : l'ISBN est obligatoire au catalogue. */
export type ImportedDetails = BookSearchResult & { isbn13: string };

export interface FoundBook {
    row: LibraryImportRow;
    details: ImportedDetails;
}

export interface SearchStep {
    /** Lignes cherchées, à enregistrer ; vide s'il n'y a rien à faire. */
    searched: LibraryImportRow[];
    found: FoundBook[];
    /** Le catalogue n'a pas répondu : lignes laissées en attente. */
    failed: boolean;
}

/** Langue sûre d'après l'ISBN ; Open Library étiquette mal des éditions. */
function isbnLanguage(isbn13: string): string | undefined {
    if (isFrenchIsbn13(isbn13)) return "fr";
    if (isEnglishIsbn13(isbn13)) return "en";
    return undefined;
}

/**
 * Fiche à créer pour une ligne. Titre, auteur et ISBN viennent du fichier :
 * Open Library regroupe les éditions par œuvre et peut répondre « Nineteen
 * Eighty-Four » pour l'ISBN d'un « 1984 » français. Le reste vient de la
 * source, complétée par le fichier.
 */
export function importedDetails(
    row: LibraryImportRow,
    source: BookSearchResult,
): BookSearchResult {
    const isbn13 = row.isbn13 ?? source.isbn13;
    return {
        ...source,
        title: row.title,
        author: row.author,
        isbn13,
        language: (isbn13 && isbnLanguage(isbn13)) || source.language,
        pageCount: source.pageCount ?? row.pageCount ?? undefined,
        publisher: source.publisher ?? row.publisher ?? undefined,
        year: source.year ?? row.publishedYear ?? undefined,
    };
}

type Search = (
    rows: LibraryImportRow[],
) => Promise<(BookSearchResult | null | undefined)[]>;

/** Lignes à chercher maintenant, et où ; null s'il faut attendre. */
function nextSearch(
    rows: LibraryImportRow[],
    { openLibrary, google }: ImportCatalogues,
): { batch: LibraryImportRow[]; search: Search } | null {
    if (openLibrary.isAvailable()) {
        const isNew = (row: LibraryImportRow) => !row.unknownToOpenLibrary;
        const withIsbn = rows
            .filter((row) => isNew(row) && row.isbn13)
            .slice(0, ISBN_BATCH_SIZE);
        if (withIsbn.length > 0)
            return {
                batch: withIsbn,
                search: async (batch) => {
                    const isbns = batch.map((row) => row.isbn13!);
                    const known = await openLibrary.findByIsbns(isbns);
                    return isbns.map((isbn13) => known.get(isbn13));
                },
            };
        const withoutIsbn = rows.find(isNew);
        if (withoutIsbn)
            return {
                batch: [withoutIsbn],
                search: async ([row]) => [await openLibrary.findByWork(row)],
            };
    }

    const left = rows.find((row) => row.unknownToOpenLibrary);
    if (!left || (google && !google.isAvailable())) return null;
    return {
        batch: [left],
        search: async ([row]) => [google ? await google.find(row) : null],
    };
}

/**
 * Cherche les prochaines lignes en attente : Open Library par lots d'ISBN,
 * puis par titre et auteur, enfin Google Books pour ce qu'elle ne connaît
 * pas. Met à jour les lignes sans les enregistrer. Une panne laisse la ligne
 * en attente ; seule une réponse négative du dernier catalogue la déclare
 * introuvable.
 */
export async function searchNextRows(
    rows: LibraryImportRow[],
    catalogues: ImportCatalogues,
): Promise<SearchStep> {
    const next = nextSearch(rows, catalogues);
    if (!next) return { searched: [], found: [], failed: false };
    const { batch, search } = next;

    let results: Awaited<ReturnType<Search>>;
    try {
        results = await search(batch);
    } catch (error) {
        if (!(error instanceof CatalogueUnavailableError)) throw error;
        for (const row of batch) row.attempts += 1;
        return { searched: batch, found: [], failed: true };
    }

    const found: FoundBook[] = [];
    batch.forEach((row, i) => {
        const source = results[i];
        const details = source && importedDetails(row, source);
        if (details?.isbn13) {
            found.push({
                row,
                details: { ...details, isbn13: details.isbn13 },
            });
        } else if (row.unknownToOpenLibrary) {
            row.state = LibraryImportRowState.NOT_FOUND;
        } else {
            row.unknownToOpenLibrary = true;
        }
    });
    return { searched: batch, found, failed: false };
}
