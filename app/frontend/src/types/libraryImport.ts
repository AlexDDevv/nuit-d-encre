import type { UserBookStatus } from "./user-book";

/** Livre lu dans un export Goodreads, prêt à être envoyé au serveur. */
export type GoodreadsBook = {
    title: string;
    author: string;
    /** Null quand le fichier n'en donne pas de valide (courant). */
    isbn13: string | null;
    status: UserBookStatus;
    /** AAAA-MM-JJ, seulement pour un livre lu et daté. */
    finishedAt: string | null;
    /** Jour d'ajout chez Goodreads, AAAA-MM-JJ ; absent si inconnu. */
    addedOn?: string;
    /** De 1 à 5 ; null si le livre n'est pas noté. */
    rating: number | null;
    pageCount: number | null;
    publisher: string | null;
    publishedYear: number | null;
};

export type GoodreadsExport = {
    books: GoodreadsBook[];
    /** Lignes écartées : titre ou auteur absent, ou trop long. */
    unreadableCount: number;
};
