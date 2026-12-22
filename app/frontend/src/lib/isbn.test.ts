import { describe, expect, it } from "vitest";
import { hasValidIsbn13Checksum, toIsbn13 } from "./isbn";

// Risque : confirmer en vert un ISBN mal saisi (clé fausse), ou refuser la
// confirmation d'un ISBN juste à cause d'une pondération décalée.
describe("hasValidIsbn13Checksum", () => {
    it("accepte un ISBN-13 dont la clé est juste", () => {
        expect(hasValidIsbn13Checksum("9782070368228")).toBe(true);
    });

    it("refuse une faute de frappe sur un chiffre", () => {
        expect(hasValidIsbn13Checksum("9782070368238")).toBe(false);
    });

    it("refuse deux chiffres voisins inversés", () => {
        expect(hasValidIsbn13Checksum("9782070363828")).toBe(false);
    });

    it("refuse une longueur autre que 13", () => {
        expect(hasValidIsbn13Checksum("978207036822")).toBe(false);
    });
});

// Risque : un ISBN mal converti rattache un livre importé à une autre fiche.
describe("toIsbn13", () => {
    it("convertit un ISBN-10 en recalculant la clé", () => {
        expect(toIsbn13("207036822X")).toBe("9782070368228");
    });

    it("accepte la clé X d'un ISBN-10", () => {
        expect(toIsbn13("080442957X")).toBe("9780804429573");
    });

    it("garde un ISBN-13 valide, tirets retirés", () => {
        expect(toIsbn13("978-2-07-036822-8")).toBe("9782070368228");
    });

    it("écarte un ISBN dont la clé est fausse, en 10 comme en 13", () => {
        expect(toIsbn13("2070368226")).toBeNull();
        expect(toIsbn13("9782070368238")).toBeNull();
    });
});
