import { registerEnumType } from "type-graphql";
import { Book } from "../../database/entities/book/book";

/** Résumé posé par l'import quand aucune source n'en fournit. */
export const IMPORTED_SUMMARY_PLACEHOLDER =
    "Importé depuis une source externe.";

/** Catégorie par défaut d'un import, à compléter : jamais base de rapprochement. */
export const FALLBACK_CATEGORY_NAME = "Autre";

/** Champ d'une fiche importée qui reste à compléter. */
const MISSING_BOOK_FIELDS = [
    "summary",
    "pageCount",
    "format",
    "category",
] as const;

export type MissingBookField = (typeof MISSING_BOOK_FIELDS)[number];

export const MissingBookFieldEnum = Object.fromEntries(
    MISSING_BOOK_FIELDS.map((field) => [field, field]),
) as { [K in MissingBookField]: K };

registerEnumType(MissingBookFieldEnum, { name: "MissingBookField" });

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
    if (book.category?.name === FALLBACK_CATEGORY_NAME)
        missing.push("category");
    return missing;
}

export function isImportedBookIncomplete(book: Book): boolean {
    return missingImportedBookFields(book).length > 0;
}
