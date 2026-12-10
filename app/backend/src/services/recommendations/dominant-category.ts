import { FALLBACK_CATEGORY_NAME } from "../books/imported-book";

export type CategoryCount = { categoryId: string; name: string; count: number };

/**
 * Catégorie d'un auteur : la plus fréquente parmi ses livres, « Autre » exclue
 * (fourre-tout des imports, sans rien de commun). Égalité tranchée par le nom,
 * pour un résultat stable d'une visite à l'autre. `null` si rien d'utilisable.
 */
export function pickDominantCategory(counts: CategoryCount[]): string | null {
    const [best] = counts
        .filter((entry) => entry.name !== FALLBACK_CATEGORY_NAME)
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return best?.categoryId ?? null;
}
