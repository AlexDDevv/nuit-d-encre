import { describe, expect, it } from "vitest";
import { maskFrenchDate } from "./dateInput";

// Risque : la saisie d'une date de naissance se bloque ou se corrompt (barre en
// trop, chiffre perdu, impossible d'effacer une barre).
describe("maskFrenchDate", () => {
    it("pose les barres à mesure que les chiffres arrivent", () => {
        expect(maskFrenchDate("1")).toBe("1");
        expect(maskFrenchDate("120")).toBe("12/0");
        expect(maskFrenchDate("12031828")).toBe("12/03/1828");
    });

    it("ne pose pas de barre tant que le chiffre suivant manque, pour pouvoir l'effacer", () => {
        expect(maskFrenchDate("12/")).toBe("12");
        expect(maskFrenchDate("12/03/")).toBe("12/03");
    });

    it("ignore tout ce qui n'est pas un chiffre et s'arrête à huit chiffres", () => {
        expect(maskFrenchDate("12-03.1828")).toBe("12/03/1828");
        expect(maskFrenchDate("120318289")).toBe("12/03/1828");
    });
});
