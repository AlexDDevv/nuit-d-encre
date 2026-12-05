/**
 * Formats d'un livre, source unique (colonne enum, validation des inputs).
 * Un format ajouté ici demande une migration de `book_format_enum`.
 */
export const BOOK_FORMATS = [
    "hardcover",
    "paperback",
    "large",
    "semi_pocket",
    "pocket",
    "ebook",
    "audiobook",
] as const;

export type BookFormat = (typeof BOOK_FORMATS)[number];
