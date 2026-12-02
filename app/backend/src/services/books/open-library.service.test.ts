import { normalizeOpenLibraryWork } from "./open-library.service";

// Risque : la carte d'un résultat externe annonce une langue fausse (la
// première des langues de toutes les éditions de l'œuvre).
describe("normalizeOpenLibraryWork", () => {
    it("retient l'édition francophone et l'annonce en français", () => {
        const result = normalizeOpenLibraryWork({
            title: "Crime et Châtiment",
            language: ["fin", "fre", "eng"],
            isbn: ["9780140449136", "9782070392254"],
        });
        expect(result?.isbn13).toBe("9782070392254");
        expect(result?.language).toBe("fr");
    });

    it("n'annonce aucune langue quand l'édition retenue est ambiguë", () => {
        const result = normalizeOpenLibraryWork({
            title: "Crime and Punishment",
            language: ["fin", "fre", "eng"],
            isbn: ["9780140449136"],
        });
        expect(result?.language).toBeUndefined();
    });

    it("garde la langue quand l'œuvre n'en a qu'une", () => {
        const result = normalizeOpenLibraryWork({
            title: "Crime and Punishment",
            language: ["eng"],
            isbn: ["9780140449136"],
        });
        expect(result?.language).toBe("en");
    });
});
