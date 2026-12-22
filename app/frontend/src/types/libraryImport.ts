import type { ReactNode } from "react";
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

/** Import envoyé au serveur. */
export type ImportLibraryInput = {
    books: GoodreadsBook[];
    /** Reprend les étoiles du fichier, en critiques publiques. */
    includeRatings: boolean;
};

export type LibraryImportProgress = {
    total: number;
    pending: number;
    added: number;
    alreadyThere: number;
    notFound: number;
};

export type LibraryImport = {
    id: string;
    createdAt: string;
    /** Null tant que des livres restent à chercher. */
    finishedAt: string | null;
    /** Le forfait d'XP est tombé avec cet import (premier import). */
    xpGranted: boolean;
    /** Un catalogue tarde à répondre : la recherche reprendra seule. */
    isPaused: boolean;
    progress: LibraryImportProgress;
};

export type MissingBook = {
    id: string;
    title: string;
    author: string;
};

/** Fichier lu et accepté, prêt à être vérifié. */
export type ImportDraft = GoodreadsExport & { fileName: string };

/** Fichier refusé avant tout envoi. */
export type ImportFileRefusal =
    { reason: "foreign" | "empty" } | { reason: "tooMany"; count: number };

export type ImportDraftSummary = {
    byStatus: Record<UserBookStatus, number>;
    /** Livres notés : autant de notes publiques si elles sont reprises. */
    rated: number;
    /** Livres lus sans date dans le fichier. */
    undatedRead: number;
};

/** Issue d'un import terminé, qui choisit le titre du rapport. */
export type ImportOutcome =
    | "allFound"
    | "someMissing"
    | "nothingNew"
    | "nothingNewSomeMissing"
    | "nothingFound";

/* ──────────────────────────── Interface ──────────────────────────── */

export type ImportStep = "choice" | "limit" | "preview" | "tracking" | "report";

export type ImportCopy = { title: string; lead: string };

export type ImportFileStepProps = {
    refusal: ImportFileRefusal | null;
    isReading: boolean;
    onFile: (file: File) => void;
};

export type ImportPreviewProps = {
    draft: ImportDraft;
    isLaunching: boolean;
    launchError?: Error;
    onLaunch: (includeRatings: boolean) => void;
    onChangeFile: () => void;
    /** Un autre import tourne : ouvrir son suivi. */
    onFollow: () => void;
};

export type ImportSummaryProps = {
    draft: ImportDraft;
    summary: ImportDraftSummary;
    includeRatings: boolean;
    onIncludeRatingsChange: (include: boolean) => void;
    disabled: boolean;
    /** Panneau latéral des grands écrans, qui porte aussi le bouton. */
    action?: ReactNode;
};

export type ImportBooksProps = {
    books: GoodreadsBook[];
    undatedRead: number;
    showRatings: boolean;
    /** Tableau (grand écran) ou lignes. */
    asTable: boolean;
};

export type ImportBookViewProps = Pick<
    ImportBooksProps,
    "books" | "showRatings"
>;

export type ImportBookRowProps = {
    title: string;
    author: string;
    className?: string;
    /** Sous l'auteur (statut, date) ou en face (action). */
    children: ReactNode;
};

export type ImportTrackingProps = {
    libraryImport: LibraryImport;
    justLaunched: boolean;
    hasError: boolean;
    onRetry: () => void;
};

export type ImportFiguresProps = {
    progress: LibraryImportProgress;
    showPending?: boolean;
};

export type ImportReportProps = {
    libraryImport: LibraryImport;
    onNewImport: () => void;
};

export type MissingBooksProps = { count: number };

export type UndatedReadNoteProps = { count: number };

export type FileRefusalNoteProps = { refusal: ImportFileRefusal };

export type ImportLinkProps = {
    /** Bouton de la carte des rayons vides, au lieu du lien discret. */
    asButton?: boolean;
};

export type RunningImportBannerProps = { progress: LibraryImportProgress };

export type LaunchErrorBannerProps = {
    error: Error;
    onRetry: () => void;
    onFollow: () => void;
};

export type EmptyLibraryProps = { isImporting: boolean };
