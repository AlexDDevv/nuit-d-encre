import { describe, expect, it } from "vitest";
import { hueFor, monogram } from "./monogram";

// Risque : un même lecteur affiche des initiales différentes selon la page, ou
// un pseudo à un seul mot, accentué ou d'une lettre donne un médaillon faux.
describe("monogram", () => {
    it("prend l'initiale des deux premiers mots, quel que soit le séparateur", () => {
        expect(monogram("Jean Dupont")).toBe("JD");
        expect(monogram("marc.lefèvre")).toBe("ML");
        expect(monogram("jean-pierre_martin")).toBe("JP");
    });

    it("prend les deux premières majuscules d'un mot unique", () => {
        expect(monogram("JeanDupont")).toBe("JD");
    });

    it("prend sinon les deux premières lettres, accents compris", () => {
        expect(monogram("élodie")).toBe("ÉL");
        expect(monogram("x")).toBe("X");
    });

    it("ignore les espaces en bordure", () => {
        expect(monogram("  Jean Dupont ")).toBe("JD");
        expect(monogram("  ")).toBe("");
    });
});

// Risque : la teinte d'un avatar change d'un rendu à l'autre ou sort du cercle.
describe("hueFor", () => {
    it("donne toujours la même teinte, entre 0 et 359, pour un même nom", () => {
        for (const name of ["Jean Dupont", "élodie", "x", ""]) {
            const hue = hueFor(name);
            expect(hueFor(name)).toBe(hue);
            expect(hue).toBeGreaterThanOrEqual(0);
            expect(hue).toBeLessThan(360);
            expect(Number.isInteger(hue)).toBe(true);
        }
    });
});
