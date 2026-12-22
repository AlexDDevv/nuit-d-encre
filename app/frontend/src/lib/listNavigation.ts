/**
 * Navigation entre une liste paginée (catalogue, auteurs, bibliothèque) et
 * ses fiches : la page vit dans l'URL (`?page=`) pour survivre au retour.
 */

export const PAGE_PARAM = "page";
export const STATUS_PARAM = "status";
/** Filtre « liste » de la bibliothèque (`?liste=<id>`). */
export const BOOK_LIST_PARAM = "liste";

/** Numéro de page lu dans l'URL : toute valeur hors entier ≥ 1 vaut 1. */
export function parsePageParam(value: string | null): number {
    if (!value || !/^\d+$/.test(value)) return 1;
    const page = Number(value);
    return page >= 1 ? page : 1;
}

/**
 * Adresse de la liste d'où vient la fiche (`state.from`, posé par la carte),
 * si c'est bien `listPath` : sinon `null`, et le lien de retour mène à la
 * liste sans paramètres. L'état d'historique peut venir d'ailleurs.
 */
export function readListReturn(
    state: unknown,
    listPath: string,
): string | null {
    if (!state || typeof state !== "object" || !("from" in state)) return null;
    const { from } = state;
    if (typeof from !== "string") return null;
    const pathname = from.split(/[?#]/)[0];
    return pathname === listPath ? from : null;
}

/**
 * Pose (ou retire, avec `null`) un filtre de liste dans l'URL. Un changement
 * réel renvoie à la page 1 ; une réécriture à l'identique (recherche relue au
 * montage) garde la page, sans quoi le retour depuis une fiche la perdrait.
 */
export function withListParam(
    params: URLSearchParams,
    key: string,
    value: string | null,
): URLSearchParams {
    const next = new URLSearchParams(params);
    if (next.get(key) === value) return next;
    if (value === null) next.delete(key);
    else next.set(key, value);
    next.delete(PAGE_PARAM);
    return next;
}

/** Page `page` d'une liste déjà chargée, et sa place (« 21 à 40 »). */
export function pageSlice<T>(items: T[], page: number, perPage: number) {
    const lastPage = Math.max(1, Math.ceil(items.length / perPage));
    const current = Math.min(page, lastPage);
    const start = (current - 1) * perPage;
    const shown = items.slice(start, start + perPage);
    return {
        items: shown,
        page: current,
        from: start + 1,
        to: start + shown.length,
    };
}
