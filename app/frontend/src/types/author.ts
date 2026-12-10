import { Book, UseBooksMode } from "./book";
import { User } from "./user";

export interface Author {
    id: string;
    firstname: string;
    lastname: string;
    birthDate?: string;
    biography?: string;
    nationality?: string;
    wikipediaUrl?: string;
    officialWebsite?: string;
    books: Book[];
    bookCount?: number;
    createdAt?: string;
    user?: User | null;
    /** Fiche à compléter : règle du back (missingAuthorFields). */
    isIncomplete?: boolean;
    /** Champs à compléter, nommés par le back, dans l'ordre du formulaire. */
    missingFields?: string[];
}

export type CreateAuthorInput = Author;

export type UpdateAuthorInput = Partial<CreateAuthorInput> & { id: string };

export type UseAuthorsMode = UseBooksMode;

/* ──────────────────────────── Props de composants ──────────────────────────── */

export type AuthorCardProps = {
    id: string;
    firstname: string;
    lastname: string;
    isIncomplete?: boolean;
    nationality?: string;
    bookCount?: number;
    birthDate?: string;
    biography?: string;
    wikipediaUrl?: string;
    officialWebsite?: string;
};

export type MonogramCoverProps = {
    first: string;
    last: string;
};

export type AuthorCardLinksProps = {
    officialWebsite?: string;
    wikipediaUrl?: string;
};

export type SimilarAuthorsProps = {
    authorId: string;
};
