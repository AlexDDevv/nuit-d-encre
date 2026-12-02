import { slugify } from "@/lib/utils";

/** Bornes de `CreateBookListInput` / `UpdateBookListItemInput` côté back. */
export const BOOK_LIST_NAME_MAX = 80;
export const BOOK_LIST_DESCRIPTION_MAX = 500;
export const BOOK_LIST_NOTE_MAX = 280;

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
