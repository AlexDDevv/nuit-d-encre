import { Author } from "../../database/entities/author/author";
import { missingAuthorFields } from "./author-completion";

const completeAuthor = () =>
    Object.assign(new Author(), {
        firstname: "Jules",
        lastname: "Verne",
        birthDate: "1828-02-08",
        nationality: "fr",
        wikipediaUrl: "https://fr.wikipedia.org/wiki/Jules_Verne",
        biography: "Romancier français.",
    });

// Risque : l'XP de complétion d'une fiche auteur est accordée alors qu'un champ
// manque, ou le bandeau nomme un champ déjà rempli.
describe("missingAuthorFields", () => {
    it("ne nomme rien pour une fiche complète", () => {
        expect(missingAuthorFields(completeAuthor())).toEqual([]);
    });

    it("nomme chaque champ absent ou vide, dans l'ordre du formulaire", () => {
        expect(
            missingAuthorFields(
                Object.assign(completeAuthor(), {
                    birthDate: null,
                    biography: "",
                    wikipediaUrl: undefined,
                }),
            ),
        ).toEqual(["birthDate", "biography"]);
    });

    it("ne compte pas les liens, facultatifs (Wikipédia, site officiel)", () => {
        expect(
            missingAuthorFields(
                Object.assign(completeAuthor(), {
                    wikipediaUrl: undefined,
                    officialWebsite: undefined,
                }),
            ),
        ).toEqual([]);
    });
});
