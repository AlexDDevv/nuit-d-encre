import { Author } from "../../database/entities/author/author";

/** Champs d'une fiche auteur à renseigner, dans l'ordre du formulaire. */
const AUTHOR_COMPLETION_FIELDS = [
    "birthDate",
    "nationality",
    "biography",
    "wikipediaUrl",
] as const;

export type MissingAuthorField = (typeof AUTHOR_COMPLETION_FIELDS)[number];

/**
 * Champs d'une fiche auteur encore vides. Seule source de la règle : elle
 * ouvre l'XP de complétion et le front la lit dans `Author.isIncomplete` et
 * `Author.missingFields`.
 */
export function missingAuthorFields(author: Author): MissingAuthorField[] {
    return AUTHOR_COMPLETION_FIELDS.filter((field) => !author[field]);
}

export function isAuthorIncomplete(author: Author): boolean {
    return missingAuthorFields(author).length > 0;
}
