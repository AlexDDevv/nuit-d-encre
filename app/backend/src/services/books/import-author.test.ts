import { AppError } from "../../middlewares/error-handler";
import {
    AUTHOR_REQUIRED_CODE,
    IMPORT_AUTHOR_MAX_LENGTH,
    importAuthorName,
} from "./import-author";

const codeOf = (fn: () => unknown) => {
    try {
        fn();
    } catch (error) {
        return error instanceof AppError
            ? { status: error.statusCode, code: error.code }
            : error;
    }
    return null;
};

// Risque : un livre importé sans auteur connu est rattaché à une fiche
// fictive partagée (« Auteur inconnu ») qui regroupe des livres sans rapport.
describe("importAuthorName", () => {
    it("garde l'auteur donné par la source, même si un nom est saisi", () => {
        expect(importAuthorName("Ursula K. Le Guin", "Autre Nom")).toBe(
            "Ursula K. Le Guin",
        );
    });

    it("prend le nom saisi quand la source n'en donne pas", () => {
        expect(importAuthorName(undefined, "  Anonyme  ")).toBe("Anonyme");
        expect(importAuthorName("   ", "Lucía Ferrer")).toBe("Lucía Ferrer");
    });

    it("refuse l'import sans auteur, ni de la source ni saisi", () => {
        expect(codeOf(() => importAuthorName(undefined, null))).toEqual({
            status: 400,
            code: AUTHOR_REQUIRED_CODE,
        });
        expect(codeOf(() => importAuthorName(undefined, "   "))).toEqual({
            status: 400,
            code: AUTHOR_REQUIRED_CODE,
        });
    });

    it("refuse un nom saisi trop long", () => {
        const long = "a".repeat(IMPORT_AUTHOR_MAX_LENGTH + 1);
        expect(codeOf(() => importAuthorName(undefined, long))).toMatchObject({
            status: 400,
        });
    });
});
