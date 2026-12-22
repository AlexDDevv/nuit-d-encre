import { countOf } from "@/lib/format";

/**
 * Ligne d'une carte « Aimés par vos abonnements » : les lecteurs nommés
 * (deux au plus), puis le nombre des autres. `total` compte les nommés.
 */
export function likersLabel(names: string[], total: number): string {
    const others = total - names.length;
    if (others <= 0) {
        const last = names[names.length - 1];
        const head = names.slice(0, -1);
        return `Aimé par ${head.length ? `${head.join(", ")} et ` : ""}${last}`;
    }
    return `Aimé par ${names.join(", ")} et ${countOf(others, "autre", "autres")}`;
}
