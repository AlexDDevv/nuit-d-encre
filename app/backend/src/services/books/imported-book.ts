import { Book } from "../../database/entities/book/book";

/** Résumé posé par l'import quand aucune source n'en fournit. */
export const IMPORTED_SUMMARY_PLACEHOLDER =
    "Importé depuis une source externe.";

/**
 * Fiche importée à compléter : résumé par défaut, 0 page ou catégorie
 * « Autre ». Seule source de la règle : elle ouvre l'XP de complétion et le
 * front la lit dans `Book.isIncomplete`. Une fiche saisie à la main n'est
 * jamais signalée. La couverture n'en fait pas partie : aucun formulaire ne
 * permet d'en déposer une. `category` doit être chargée.
 */
export function isImportedBookIncomplete(book: Book): boolean {
    if (!book.isImported) return false;
    return (
        book.summary === IMPORTED_SUMMARY_PLACEHOLDER ||
        book.pageCount === 0 ||
        book.category.name === "Autre"
    );
}
