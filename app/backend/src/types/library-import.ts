/** Sort d'une ligne importée ; `PENDING` : encore à chercher. */
export enum LibraryImportRowState {
    PENDING = "PENDING",
    ADDED = "ADDED",
    ALREADY_THERE = "ALREADY_THERE",
    NOT_FOUND = "NOT_FOUND",
}
