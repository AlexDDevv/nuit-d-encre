import { normalizeIsbn13, pickPreferredIsbn13 } from "./isbn";

// Risque : un ISBN non normalisé est injecté dans l'URL d'une API externe ou
// enregistré en double.
describe("normalizeIsbn13", () => {
    it("retire tirets et espaces", () => {
        expect(normalizeIsbn13("978-2-07 036822-8")).toBe("9782070368228");
    });

    it.each([
        ["trop court", "978207036822"],
        ["avec lettres", "978207036822X"],
        ["injection de paramètre", "9782070368228&q=autre"],
        ["vide", ""],
    ])("refuse un ISBN %s", (_label, raw) => {
        expect(() => normalizeIsbn13(raw)).toThrow(
            expect.objectContaining({ statusCode: 400 }),
        );
    });
});

// Risque : un résultat externe pointe vers une édition étrangère prise au
// hasard alors qu'une édition francophone existe.
describe("pickPreferredIsbn13", () => {
    it("préfère une édition francophone (978-2 ou 979-10)", () => {
        expect(
            pickPreferredIsbn13([
                "0306406152",
                "9780306406157",
                "9791090000254",
            ]),
        ).toBe("9791090000254");
        expect(pickPreferredIsbn13(["9780306406157", "9782070368228"])).toBe(
            "9782070368228",
        );
    });

    it("se rabat sur le premier ISBN-13 sans édition francophone", () => {
        expect(pickPreferredIsbn13(["0306406152", "9780306406157"])).toBe(
            "9780306406157",
        );
    });

    it("ne prend pas un ISBN 979-1x hors domaine français pour du français", () => {
        expect(pickPreferredIsbn13(["9791160000000", "9780306406157"])).toBe(
            "9791160000000",
        );
    });
});
