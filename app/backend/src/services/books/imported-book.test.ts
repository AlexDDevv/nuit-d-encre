import { makeBook, makeCategory, makeImportedBook } from "../../test/factories";
import {
    IMPORTED_SUMMARY_PLACEHOLDER,
    isImportedBookIncomplete,
    missingImportedBookFields,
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

// Risque : le bandeau nomme un champ déjà rempli, ou en oublie un, et le
// lecteur ne sait pas quoi corriger pour toucher l'XP de complétion.
describe("missingImportedBookFields", () => {
    it("nomme chaque champ manquant d'une fiche importée, dans l'ordre du formulaire", () => {
        expect(
            missingImportedBookFields(
                makeImportedBook({
                    summary: IMPORTED_SUMMARY_PLACEHOLDER,
                    pageCount: 0,
                    category: makeCategory("Autre"),
                }),
            ),
        ).toEqual(["summary", "pageCount", "category"]);
        expect(
            missingImportedBookFields(makeImportedBook({ pageCount: 0 })),
        ).toEqual(["pageCount"]);
    });

    it("nomme le format d'un livre importé sans format, avant la catégorie", () => {
        expect(
            missingImportedBookFields(
                makeImportedBook({
                    format: null,
                    category: makeCategory("Autre"),
                }),
            ),
        ).toEqual(["format", "category"]);
    });

    it("ne nomme rien pour un livre saisi à la main", () => {
        expect(missingImportedBookFields(makeBook({ pageCount: 0 }))).toEqual(
            [],
        );
    });
});
