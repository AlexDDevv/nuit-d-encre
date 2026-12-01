import { SearchPage } from "@/types/types";

/** Taille d'une page de `searchBooks` (miroir de `DB_PAGE_SIZE` côté back). */
export const SEARCH_PAGE_SIZE = 24;

/**
 * Fusion des pages de la recherche en base dans le cache Apollo : la page 1
 * remplace tout (nouvelle recherche ou rafraîchissement), une page suivante
 * s'ajoute sans répéter un livre déjà affiché.
 */
export function mergeSearchPages<T>(
    existing: SearchPage<T> | undefined,
    incoming: SearchPage<T>,
    page: number,
    keyOf: (item: T) => string,
): SearchPage<T> {
    if (!existing || page <= 1) return incoming;

    const seen = new Set(existing.results.map(keyOf));
    return {
        ...incoming,
        results: [
            ...existing.results,
            ...incoming.results.filter((item) => !seen.has(keyOf(item))),
        ],
    };
}
