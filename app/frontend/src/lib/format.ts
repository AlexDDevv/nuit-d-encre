/** « 1 500 » : séparateur de milliers à la française. */
export function formatNumber(n: number): string {
    return n.toLocaleString("fr-FR");
}

/** « 1 livre », « 3 livres » ; nombre formaté à la française. */
export function countOf(n: number, singular: string, plural: string): string {
    return `${formatNumber(n)} ${n >= 2 ? plural : singular}`;
}
