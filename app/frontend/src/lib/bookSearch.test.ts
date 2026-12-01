import { describe, expect, it } from "vitest";
import { mergeSearchPages } from "./bookSearch";

type Item = { id: string };
const page = (ids: string[], hasMore = true) => ({
    results: ids.map((id) => ({ id })),
    totalCount: 10,
    hasMore,
});
const key = (item: Item) => item.id;

// Risque : « Voir plus » duplique ou perd des livres, ou une nouvelle
// recherche affiche encore les pages de la précédente.
describe("mergeSearchPages", () => {
    it("ajoute la page suivante à la suite des résultats déjà chargés", () => {
        const merged = mergeSearchPages(
            page(["a", "b"]),
            page(["c"], false),
            2,
            key,
        );
        expect(merged.results.map(key)).toEqual(["a", "b", "c"]);
        expect(merged.hasMore).toBe(false);
    });

    it("repart de zéro quand la première page revient (nouvelle recherche ou rafraîchissement)", () => {
        const merged = mergeSearchPages(
            page(["a", "b", "c"]),
            page(["x"]),
            1,
            key,
        );
        expect(merged.results.map(key)).toEqual(["x"]);
    });

    it("n'affiche pas deux fois un livre décalé d'une page à l'autre", () => {
        const merged = mergeSearchPages(
            page(["a", "b"]),
            page(["b", "c"]),
            2,
            key,
        );
        expect(merged.results.map(key)).toEqual(["a", "b", "c"]);
    });
});
