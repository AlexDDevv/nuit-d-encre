import { AppError } from "../../middlewares/error-handler";

/** Code reçu par le front : la source ne connaît pas l'auteur, à saisir. */
export const AUTHOR_REQUIRED_CODE = "AUTHOR_REQUIRED";
/** Prénom et nom, 100 caractères chacun au plus (fiche auteur). */
export const IMPORT_AUTHOR_MAX_LENGTH = 200;

/**
 * Auteur d'un livre importé : celui des catalogues (Open Library, puis Google
 * Books) s'il est connu, sinon le nom saisi par le lecteur dans l'aperçu.
 * Aucun auteur de remplacement : un livre a toujours un auteur réel, quitte à
 * ce qu'il soit « Anonyme ».
 */
export function importAuthorName(
    sourceAuthor: string | undefined,
    typedAuthor: string | null | undefined,
): string {
    const fromSource = sourceAuthor?.trim();
    if (fromSource) return fromSource;

    const typed = typedAuthor?.trim();
    if (!typed) {
        throw new AppError(
            "Auteur requis : la source ne le précise pas",
            400,
        ).withCode(AUTHOR_REQUIRED_CODE);
    }
    if (typed.length > IMPORT_AUTHOR_MAX_LENGTH) {
        throw new AppError("Nom d'auteur trop long", 400);
    }
    return typed;
}
