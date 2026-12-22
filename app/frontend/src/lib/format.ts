/** « 1 500 » : séparateur de milliers à la française. */
export function formatNumber(n: number): string {
    return n.toLocaleString("fr-FR");
}

/** Mot accordé, quand le nombre s'affiche à part (« livre », « livres »). */
export function pluralOf(n: number, singular: string, plural: string): string {
    return n >= 2 ? plural : singular;
}

/** « 1 livre », « 3 livres » ; nombre formaté à la française. */
export function countOf(n: number, singular: string, plural: string): string {
    return `${formatNumber(n)} ${pluralOf(n, singular, plural)}`;
}
