import { describe, expect, it } from "vitest";
import { bookListPath, moveItem } from "./bookList";

// Risque : monter ou descendre un livre le perd ou le duplique.
describe("moveItem", () => {
    it("échange un élément avec son voisin", () => {
        expect(moveItem(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
        expect(moveItem(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
    });

    it("laisse la liste inchangée aux bords", () => {
        expect(moveItem(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"]);
        expect(moveItem(["a", "b", "c"], 2, 1)).toEqual(["a", "b", "c"]);
    });

    it("ne modifie pas le tableau reçu", () => {
        const ids = ["a", "b"];
        moveItem(ids, 0, 1);
        expect(ids).toEqual(["a", "b"]);
    });
});

// Risque : un lien de liste dont l'id n'est plus lisible par `slice(0, 36)`.
describe("bookListPath", () => {
    it("place l'id avant le nom slugifié", () => {
        const id = "3f2b6c1e-0d4a-4b8e-9a51-7c2d1e0f9a3b";
        const path = bookListPath({ id, name: "Polars nordiques !" });
        expect(path).toBe(`/listes/${id}-polars-nordiques`);
        expect(path.slice("/listes/".length).slice(0, 36)).toBe(id);
    });
});
