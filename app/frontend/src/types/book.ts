import type { BookReview } from "./book-review";
import { ReactNode } from "react";
import { IconType } from "react-icons";

import { Author } from "./author";
import { User } from "./user";
import { CategoryBook } from "./category";
import { UserBook, UserBookStatus } from "./user-book";

export type BookFormat =
    | "hardcover"
    | "paperback"
    | "large"
    | "semi_pocket"
    | "pocket"
    | "ebook"
    | "audiobook";

export interface Book {
    id: string;
    title: string;
    author: Author;
    summary: string;
    publisher: string;
    publishedYear: number;
    language: string;
    pageCount: number;
    /** Null pour un livre importé tant que le format n'est pas complété. */
    format: BookFormat | null;
    category: CategoryBook;
    isbn13: string;
    coverUrl?: string;
    /** Fiche importée à compléter : règle du back (missingImportedBookFields). */
    isIncomplete?: boolean;
    /** Champs à compléter, nommés par le back (« summary », « pageCount », « category »). */
    missingFields?: string[];
    user?: User | null;
    averageRating?: number;
    reviewCount?: number;
    recommendationCount?: number;
    hasUserReviewed?: boolean;
    hasUserRecommended?: boolean;
    /** Critique de l'utilisateur courant sur ce livre (null si aucune). */
    myReview?: BookReview | null;
    /** Entrée de bibliothèque de l'utilisateur courant (null si absent). */
    myUserBook?: Pick<
        UserBook,
        | "id"
        | "status"
        | "startedAt"
        | "finishedAt"
        | "readingNumber"
        | "currentPage"
        | "noteCount"
    > | null;
    isInLibrary?: boolean;
    createdAt?: string;
}

export type BookCardData = {
    id: string;
    title: string;
    author: {
        id: string;
        firstname: string;
        lastname: string;
    };
    isIncomplete?: boolean;
    coverUrl?: string;
    publishedYear?: number;
    format?: BookFormat | null;
    category?: CategoryBook;
    averageRating?: number;
    reviewCount?: number;
    isInLibrary?: boolean;
};

export interface BookSearchResult {
    id?: string;
    title: string;
    author?: string;
    // Champs enrichis pour les résultats déjà en base (cartes harmonisées) :
    authorId?: string;
    // Nombre d'ouvrages de l'auteur déjà en base (signal « auteur connu » à l'import) :
    authorBookCount?: number;
    category?: string;
    format?: BookFormat | null;
    averageRating?: number;
    reviewCount?: number;
    isInLibrary?: boolean;
    isIncomplete?: boolean;
    isbn13?: string;
    year?: number;
    publisher?: string;
    language?: string;
    coverUrl?: string;
    pageCount?: number;
    description?: string;
    isInDatabase: boolean;
    source?: "open_library" | "google_books";
    /** Aperçu : catalogues qui connaissent ce livre, fusionnés dans la fiche. */
    sources?: string[] | null;
}

export type CreateBookInput = {
    title: string;
    summary: string;
    author: string;
    isbn13: string;
    pageCount: number;
    publishedYear: number;
    language: string;
    publisher?: string;
    format: BookFormat | undefined;
    category: string;
};

export type UpdateBookInput = Partial<CreateBookInput> & { id: string };

export type UseBooksMode = {
    mode: "home" | "library";
};

export type LayoutOptionsValue = "grid" | "list" | "shelf";

export type LayoutOptions = {
    icon: IconType;
    label: string;
    /** Bulle courte au survol ; `label` reste le nom accessible. */
    tip: string;
    value: LayoutOptionsValue;
};

/** Couverture transmise par une carte à la fiche, dans l'état de navigation. */
export type BookCoverTransition = {
    id: string;
    title: string;
    author: string;
    coverUrl: string | null;
};

/* ──────────────────────────── Props de composants ──────────────────────────── */

export type BookCardProps = {
    book: BookCardData;
    className?: string;
    isInAuthorPage?: boolean;
};

export type BookCardLibraryProps = {
    id: string;
    book: Book;
    status: UserBookStatus;
    isFavorite?: boolean;
    favoriteRank?: number | null;
    layout: LayoutOptionsValue;
    onStatusChange?: (args: {
        userBookId: string;
        bookId: string;
        status: UserBookStatus;
    }) => void;
    isUpdatingUserBook?: boolean;
    /** Date de fin de lecture (`YYYY-MM-DD`), affichée quand le statut est « lu ». */
    finishedAt?: string | null;
    onFinishedAtChange?: (
        userBookId: string,
        finishedAt: string | null,
    ) => void;
    handleDeleteUserBook?: (userBookId: string) => void;
    isDeletingUserBook?: boolean;
    /** Bibliothèque d'un autre lecteur : aucune action d'édition. */
    readOnly?: boolean;
    /** Lecture en cours (1 = première) : mention « Relecture » au-delà. */
    readingNumber?: number;
    /** Page de la dernière séance de la lecture en cours. */
    currentPage?: number | null;
    /** Notes du carnet, supprimées avec le livre (propriétaire seulement). */
    noteCount?: number | null;
    /** Ouvre la saisie rapide « Noter ma page » (livre en cours). */
    onAddSession?: () => void;
};

export type StatusPillProps = {
    status: UserBookStatus;
};

export type BookShelfProps = {
    book: Book;
    status: UserBookStatus;
    finishedAt?: string | null;
    isFavorite?: boolean;
    favoriteRank?: number | null;
};

/** Page de résultats de la recherche en base (« Voir plus »). */
export type SearchPage<T> = {
    results: T[];
    totalCount: number;
    hasMore: boolean;
};

export interface BookSearchResultsProps {
    dbResults: BookSearchResult[];
    dbTotal: number;
    hasMore: boolean;
    onLoadMore: () => void;
    isLoadingMore: boolean;
    externalResults: BookSearchResult[];
    isSearchingDb: boolean;
    isSearchingExternal: boolean;
    hasError?: boolean;
    query?: string;
}

export type BooksSectionLayoutProps = {
    title: string;
    seeMoreLink?: {
        to: string;
        ariaLabel: string;
    };
    className?: string;
    children: ReactNode;
};

export type LayoutButtonsProps = {
    activeLayout: LayoutOptionsValue;
    onLayoutChange: (layout: LayoutOptionsValue) => void;
};

export type SummaryWithNoticeProps = {
    summary: string | null | undefined;
    /** Notice rendue à côté du résumé, ou dessous en deux colonnes (`wide`). */
    notice: (wide: boolean) => ReactNode;
};

export type BookNoticeProps = {
    book: Book;
    /** Lignes sur deux colonnes (notice en pleine largeur). */
    wide?: boolean;
};

export type PreviewNoticeProps = {
    book: BookSearchResult;
    /** Lignes sur deux colonnes (notice en pleine largeur). */
    wide?: boolean;
};

/** Petite couverture, titre et auteur d'un livre (dialogues, en-têtes). */
export type BookIdentityProps = {
    title: string;
    author: string;
    coverUrl?: string | null;
    /** Surtitre au-dessus du titre (« Ajouter à une liste »). */
    eyebrow?: string;
};

/** Dialogues d'une carte de la bibliothèque (retrait, favoris). */
export type LibraryCardDialogsProps = Pick<
    BookCardLibraryProps,
    | "id"
    | "book"
    | "isFavorite"
    | "favoriteRank"
    | "noteCount"
    | "readingNumber"
    | "handleDeleteUserBook"
    | "isDeletingUserBook"
> & {
    confirming: boolean;
    onCloseConfirm: () => void;
    favOpen: boolean;
    onCloseFav: () => void;
};

/** Livre aimé par des lecteurs suivis : les deux plus récents sont nommés. */
export type FollowingLikedBook = {
    book: BookCardData;
    likerCount: number;
    likers: { id: string; userName: string }[];
};

export type SimilarBooksProps = {
    bookId: string;
    categoryName: string;
};

export type PreviewDetailsProps = {
    book: BookSearchResult;
    isAuthenticated: boolean;
    isImporting: boolean;
    /** `authorName` : saisi seulement quand aucune source ne donne l'auteur. */
    onImport: (authorName?: string) => void;
    loginHref: string;
};

export type ImportAuthorForm = { authorName: string };
