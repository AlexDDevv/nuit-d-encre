import { describe, expect, it } from "vitest";
import { quotePageRule } from "./quote";

// Risque : une page hors du livre est acceptée, ou refusée à tort pour un
// livre dont le nombre de pages est inconnu.
describe("quotePageRule", () => {
    it("accepte une page vide (facultative)", () => {
        expect(quotePageRule(300)("")).toBe(true);
        expect(quotePageRule(300)(undefined)).toBe(true);
    });

    it("refuse une page inférieure à 1", () => {
        expect(quotePageRule(300)("0")).toEqual(expect.any(String));
    });

    it("refuse une page au-delà du livre", () => {
        expect(quotePageRule(300)("301")).toEqual(expect.any(String));
        expect(quotePageRule(300)("300")).toBe(true);
    });

    it("accepte toute page quand le nombre de pages est inconnu", () => {
        expect(quotePageRule(0)("999")).toBe(true);
    });
});
