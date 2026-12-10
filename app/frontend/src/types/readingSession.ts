import type { ReportReason } from "./moderation";
import { UserBookStatus } from "./user-book";

/** Séance du carnet de lecture : page atteinte un jour donné, note facultative. */
export interface ReadingSession {
    id: string;
    readingNumber: number;
    page: number;
    /** Jour de lecture `YYYY-MM-DD` (heure de Paris). */
    readOn: string;
    note: string | null;
    isShared: boolean;
    /** Motif d'un masquage de la note, lu seulement par l'auteur et l'équipe. */
    moderationReason?: ReportReason | null;
    createdAt: string;
    updatedAt: string;
    /** XP gagnée par la saisie : renvoyée par les mutations seulement. */
    reward?: ReadingReward | null;
}

/** XP de régularité gagnée par une saisie (jour de lecture, série). */
export interface ReadingReward {
    xp: number;
    /** Jours de lecture consécutifs jusqu'au jour saisi (0 sans XP du jour). */
    streakDays: number;
}

/** Retour affiché après l'enregistrement d'une séance. */
export interface SessionFeedback {
    tone: "reward" | "neutral";
    title: string;
    description?: string;
    /** Série de 7 jours atteinte : losanges de la semaine dans le toast. */
    week?: boolean;
}

/** Avancement d'une lecture : page atteinte rapportée au nombre de pages. */
export interface ReadingProgressValue {
    page: number;
    /** Nombre de pages du livre ; 0 s'il est inconnu (pas de pourcentage). */
    total: number;
    /** Pourcentage arrondi, null sans nombre de pages. */
    percent: number | null;
}

/** Jour d'une séance proposé par la saisie rapide. */
export type SessionDayChoice = "today" | "yesterday" | "other";

export interface AddReadingSessionInput {
    userBookId: string;
    page: number;
    readOn?: string;
    note?: string;
    isShared?: boolean;
}

export interface UpdateReadingSessionInput {
    id: string;
    page?: number;
    readOn?: string;
    /** Une note vide ou nulle l'efface. */
    note?: string | null;
    isShared?: boolean;
}

export interface ReadingSessionsFilters {
    userBookId: string;
    page?: number;
    limit?: number;
}

/** Séances d'une même lecture (1re lecture, relecture...). */
export interface ReadingSessionGroup {
    readingNumber: number;
    sessions: ReadingSession[];
}

/* ──────────────────────────── Props de composants ──────────────────────────── */

/** Lecture visée par la saisie rapide (carte de bibliothèque, fiche livre). */
export interface ReadingSessionTarget {
    userBookId: string;
    /** Livre de l'entrée : cible d'une citation relevée depuis la séance. */
    bookId: string;
    status: UserBookStatus;
    /** Numéro de la lecture en cours : rappel de sa dernière séance. */
    readingNumber: number;
    title: string;
    author: string;
    /** Nombre de pages du livre ; 0 s'il est inconnu. */
    pageCount: number;
}

export interface ReadingSessionDialogProps {
    isOpen: boolean;
    onClose: () => void;
    target: ReadingSessionTarget;
    /** Séance modifiée ; absente pour une nouvelle séance. */
    session?: ReadingSession | null;
}

export interface ReadingSessionFormValues {
    page: string;
    day: SessionDayChoice;
    /** Jour choisi via « Autre date… » (`YYYY-MM-DD`). */
    otherDay: string;
    note: string;
    isShared: boolean;
}

export interface ReadingProgressLineProps {
    page?: number | null;
    pageCount: number;
}

export interface ReadingNumberMarkProps {
    readingNumber?: number;
}

export interface ReadingHeadProps {
    status: UserBookStatus;
    readingNumber?: number;
    page?: number | null;
    pageCount: number;
    startedAt?: string | null;
    finishedAt?: string | null;
    /** Bouton « Noter ma page » (propriétaire seulement). */
    onAddSession?: () => void;
}

export interface ReadingDateCellProps {
    label: string;
    /** Date `YYYY-MM-DD` ; « Pas encore » sans date. */
    value?: string | null;
}

export interface ReadingJournalProps {
    sessions: ReadingSession[];
    /** Numéro de la lecture en cours (libellé « En cours »). */
    currentReading?: number;
    /** Lecture en cours terminée : date affichée sur son groupe. */
    finishedAt?: string | null;
    /** Menu Modifier / Supprimer sur chaque séance (propriétaire). */
    onEdit?: (session: ReadingSession) => void;
    onDelete?: (session: ReadingSession) => void;
}

export interface ReadingSessionItemProps {
    session: ReadingSession;
    delta: number;
    isLatest: boolean;
    onEdit?: (session: ReadingSession) => void;
    onDelete?: (session: ReadingSession) => void;
}

export interface MyReadingBlockProps {
    userBook: {
        id: string;
        status: UserBookStatus;
        startedAt?: string | null;
        finishedAt?: string | null;
        readingNumber?: number;
        currentPage?: number | null;
    };
    bookId: string;
    title: string;
    author: string;
    pageCount: number;
}
