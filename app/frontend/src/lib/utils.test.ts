import { describe, expect, it } from "vitest";
import { slugify } from "./utils";

// Risque : un slug mal formé produit une URL de fiche cassée ou ambiguë.
describe("slugify", () => {
    it("lowercases and replaces spaces with dashes", () => {
        expect(slugify("Le Petit Prince")).toBe("le-petit-prince");
    });

    it("strips accents and special characters", () => {
        expect(slugify("Antoine de Saint-Exupéry")).toBe(
            "antoine-de-saint-exupery",
        );
        expect(slugify("L'Étranger !")).toBe("letranger");
    });

    it("collapses consecutive separators", () => {
        expect(slugify("  Voyage   au bout -- de la nuit  ")).toBe(
            "voyage-au-bout-de-la-nuit",
        );
    });
});
