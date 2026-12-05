import { makeBook, makeCategory, makeImportedBook } from "../../test/factories";
import {
    IMPORTED_SUMMARY_PLACEHOLDER,
    isImportedBookIncomplete,
} from "./imported-book";

// Risque : le bandeau « fiche à compléter » s'affiche sur une fiche saisie à
// la main, ou l'XP de complétion est accordée à une fiche encore incomplète.
describe("isImportedBookIncomplete", () => {
    it("ne signale jamais un livre saisi à la main", () => {
        expect(isImportedBookIncomplete(makeBook({ pageCount: 0 }))).toBe(
            false,
        );
    });

    it("signale un livre importé avec le résumé par défaut, 0 page ou la catégorie « Autre »", () => {
        expect(
            isImportedBookIncomplete(
                makeImportedBook({ summary: IMPORTED_SUMMARY_PLACEHOLDER }),
            ),
        ).toBe(true);
        expect(
            isImportedBookIncomplete(makeImportedBook({ pageCount: 0 })),
        ).toBe(true);
        expect(
            isImportedBookIncomplete(
                makeImportedBook({ category: makeCategory("Autre") }),
            ),
        ).toBe(true);
    });

    it("ignore la couverture, qu'aucun formulaire ne permet de déposer", () => {
        expect(
            isImportedBookIncomplete(makeImportedBook({ coverUrl: undefined })),
        ).toBe(false);
    });
});
