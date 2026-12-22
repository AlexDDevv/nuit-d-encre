import { countOf } from "@/lib/format";
import { slugify } from "@/lib/utils";

/** Bornes de `CreateBookListInput` / `UpdateBookListItemInput` côté back. */
export const BOOK_LIST_NAME_MAX = 80;
export const BOOK_LIST_DESCRIPTION_MAX = 500;
export const BOOK_LIST_NOTE_MAX = 280;
/** Plafond de livres par liste (`MAX_ITEMS_PER_LIST` côté back). */
export const BOOK_LIST_MAX_ITEMS = 200;
/** Livres d'une liste chargés à chaque « Voir plus ». */
export const BOOK_LIST_PAGE_SIZE = 24;

/** Copie où l'élément `index` a pris la place de son voisin (inchangée aux bords). */
export function moveItem<T>(ids: T[], index: number, delta: -1 | 1): T[] {
    const target = index + delta;
    if (index < 0 || index >= ids.length) return [...ids];
    if (target < 0 || target >= ids.length) return [...ids];
    const next = [...ids];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
}

/** `/listes/<uuid>-<slug>` : seul l'id compte, un renommage garde le lien. */
export function bookListPath(list: { id: string; name: string }): string {
    return `/listes/${list.id}-${slugify(list.name)}`;
}

/** « Aucun livre », « 1 livre », « 14 livres ». */
export function bookCountLabel(count: number): string {
    if (count === 0) return "Aucun livre";
    return countOf(count, "livre", "livres");
}

/** Filtre de visibilité de la vue Listes. */
export type BookListVisibilityFilter = "ALL" | "PUBLIC" | "PRIVATE";

export function matchesVisibility(
    list: { isPrivate: boolean },
    filter: BookListVisibilityFilter,
): boolean {
    if (filter === "PUBLIC") return !list.isPrivate;
    if (filter === "PRIVATE") return list.isPrivate;
    return true;
}

/** Vue « Listes » de la bibliothèque (`?vue=listes`). */
export const LIBRARY_VIEW_PARAM = "vue";
export const LIBRARY_LISTS_VIEW = "listes";
export const LIBRARY_LISTS_PATH = `/library?${LIBRARY_VIEW_PARAM}=${LIBRARY_LISTS_VIEW}`;
