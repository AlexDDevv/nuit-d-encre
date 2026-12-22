import {
    GoodreadsBook,
    GoodreadsExport,
    ImportDraftSummary,
    ImportFileRefusal,
    ImportOutcome,
    LibraryImportProgress,
} from "@/types/types";
import { todayInputValue } from "@/lib/readingDate";
import { shiftDay } from "@/lib/readingSession";

export const LIBRARY_IMPORT_PATH = "/library/import";

/** Livres par import (`LIBRARY_IMPORT_MAX_BOOKS` côté back). */
export const LIBRARY_IMPORT_MAX_BOOKS = 2000;

/** Imports par jour et par lecteur (`LIBRARY_IMPORTS_PER_DAY` côté back). */
export const LIBRARY_IMPORTS_PER_DAY = 3;

/** Durée maximale d'une recherche (`MAX_AGE_MS` du worker). */
export const IMPORT_SEARCH_MAX_DAYS = 3;

/** Conservation du rapport (`IMPORT_RETENTION_DAYS` côté back). */
export const IMPORT_REPORT_DAYS = 30;

/** Au-delà, le fichier n'est pas lu : l'onglet se figerait sur une vidéo. */
export const EXPORT_MAX_BYTES = 20 * 1024 * 1024;

/** Livres affichés par page, dans l'aperçu comme dans les introuvables. */
export const IMPORT_PAGE_SIZE = 20;

/** Ce qui empêche d'importer ce fichier, ou null s'il convient. */
export function fileRefusal(
    parsed: GoodreadsExport | null,
): ImportFileRefusal | null {
    if (!parsed) return { reason: "foreign" };
    const count = parsed.books.length;
    if (count === 0) return { reason: "empty" };
    if (count > LIBRARY_IMPORT_MAX_BOOKS) return { reason: "tooMany", count };
    return null;
}

/** Ce que l'aperçu annonce avant l'envoi. */
export function summarizeDraft(books: GoodreadsBook[]): ImportDraftSummary {
    const summary: ImportDraftSummary = {
        byStatus: { TO_READ: 0, READING: 0, READ: 0, PAUSED: 0, ABANDONED: 0 },
        rated: 0,
        undatedRead: 0,
    };
    for (const { status, rating, finishedAt } of books) {
        summary.byStatus[status] += 1;
        if (rating !== null) summary.rated += 1;
        if (status === "READ" && !finishedAt) summary.undatedRead += 1;
    }
    return summary;
}

export function importOutcome({
    added,
    alreadyThere,
    notFound,
}: LibraryImportProgress): ImportOutcome {
    if (added > 0) return notFound > 0 ? "someMissing" : "allFound";
    if (notFound === 0) return "nothingNew";
    return alreadyThere > 0 ? "nothingNewSomeMissing" : "nothingFound";
}

/** « Lancé hier à 21 h 40 », à l'heure du lecteur. */
export function launchedLabel(createdAt: string, now = new Date()): string {
    const date = new Date(createdAt);
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const time = `${date.getHours()} h ${minutes}`;
    const day = todayInputValue(date);
    const today = todayInputValue(now);
    if (day === today) return `Lancé aujourd'hui à ${time}`;
    if (day === shiftDay(today, -1)) return `Lancé hier à ${time}`;
    const dayAndMonth = date.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
    });
    return `Lancé le ${dayAndMonth} à ${time}`;
}
