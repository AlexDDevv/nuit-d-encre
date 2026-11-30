import { BookCoverTransition } from "@/types/types";

/**
 * Transition de vue « couverture → fiche » : la couverture de la carte cliquée
 * et celle du héro de la fiche portent le même `view-transition-name`, que le
 * navigateur anime de l'une à l'autre. Le nom dépend du livre pour rester
 * unique quand une fiche affiche les cartes d'autres livres.
 */
export const bookCoverTransitionName = (bookId: string) =>
    `book-cover-${bookId}`;

/**
 * Lit la couverture transmise par la carte. L'état d'historique survit au
 * rechargement et peut venir d'ailleurs : rien n'est supposé de sa forme.
 */
export function readCoverTransition(
    state: unknown,
): BookCoverTransition | null {
    if (!state || typeof state !== "object" || !("cover" in state)) return null;
    const cover = state.cover;
    if (!cover || typeof cover !== "object") return null;
    const { id, title, author, coverUrl } = cover as Record<string, unknown>;
    if (
        typeof id !== "string" ||
        typeof title !== "string" ||
        typeof author !== "string"
    ) {
        return null;
    }
    return {
        id,
        title,
        author,
        coverUrl: typeof coverUrl === "string" ? coverUrl : null,
    };
}
