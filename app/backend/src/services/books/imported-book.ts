import { Book } from "../../database/entities/book/book";

/** Résumé posé par l'import quand aucune source n'en fournit. */
export const IMPORTED_SUMMARY_PLACEHOLDER =
    "Importé depuis une source externe.";

/** Champ d'une fiche importée qui reste à compléter. */
export type MissingBookField = "summary" | "pageCount" | "format" | "category";

/**
 * Champs d'une fiche importée encore à compléter, dans l'ordre du formulaire :
 * résumé par défaut, 0 page, sans format, catégorie « Autre ». Seule source de la règle :
 * elle ouvre l'XP de complétion et le front la lit dans `Book.isIncomplete` et
 * `Book.missingFields`. Une fiche saisie à la main n'est jamais signalée. La
 * couverture n'en fait pas partie : aucun formulaire ne permet d'en déposer
 * une. `category` doit être chargée.
 */
export function missingImportedBookFields(book: Book): MissingBookField[] {
    if (!book.isImported) return [];
    const missing: MissingBookField[] = [];
    if (book.summary === IMPORTED_SUMMARY_PLACEHOLDER) missing.push("summary");
    if (book.pageCount === 0) missing.push("pageCount");
    if (!book.format) missing.push("format");
    if (book.category?.name === "Autre") missing.push("category");
    return missing;
}

export function isImportedBookIncomplete(book: Book): boolean {
    return missingImportedBookFields(book).length > 0;
}
