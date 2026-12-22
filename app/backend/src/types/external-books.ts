/* Types de réponse des API externes (Google Books, Open Library) utilisés par
 * les services d'enrichissement et de recherche hybride. */

interface GoogleBooksIdentifier {
    type: string;
    identifier: string;
}

interface GoogleBooksVolumeInfo {
    title: string;
    authors?: string[];
    publishedDate?: string;
    publisher?: string;
    pageCount?: number;
    description?: string;
    language?: string;
    categories?: string[];
    imageLinks?: { thumbnail?: string };
    industryIdentifiers?: GoogleBooksIdentifier[];
}

export interface GoogleBooksVolume {
    volumeInfo: GoogleBooksVolumeInfo;
}

export interface GoogleBooksResponse {
    items?: GoogleBooksVolume[];
}

export interface OpenLibraryWork {
    key?: string;
    title: string;
    author_name?: string[];
    isbn?: string[];
    publisher?: string[];
    first_publish_year?: number;
    language?: string[];
    number_of_pages_median?: number;
    cover_i?: number;
    subject?: string[];
    /** Édition qui correspond le mieux à la requête (une par œuvre). */
    editions?: {
        docs: {
            title: string;
            isbn?: string[];
            language?: string[];
            publisher?: string[];
            cover_i?: number;
        }[];
    };
}

/** Édition telle que la donne `/works/<id>/editions.json`. */
export interface OpenLibraryEdition {
    title?: string;
    isbn_13?: string[];
    physical_format?: string;
    publishers?: string[];
    number_of_pages?: number;
}

export interface OpenLibraryWorkEditions {
    entries: OpenLibraryEdition[];
}

export interface OpenLibrarySearchResponse {
    numFound: number;
    docs: OpenLibraryWork[];
}
