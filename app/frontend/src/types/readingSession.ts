/** Séance du carnet de lecture : page atteinte un jour donné, note facultative. */
export interface ReadingSession {
    id: string;
    readingNumber: number;
    page: number;
    /** Jour de lecture `YYYY-MM-DD` (heure de Paris). */
    readOn: string;
    note: string | null;
    isShared: boolean;
    createdAt: string;
    updatedAt: string;
}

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
