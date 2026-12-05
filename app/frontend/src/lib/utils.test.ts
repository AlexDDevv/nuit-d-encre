import { describe, expect, it } from "vitest";
import { Author } from "@/types/types";
import { hasIncompleteInfo, slugify } from "./utils";

// Risque : un slug mal formé produit une URL de fiche cassée ou ambiguë.
describe("slugify", () => {
    it("lowercases and replaces spaces with dashes", () => {
        expect(slugify("Le Petit Prince")).toBe("le-petit-prince");
    });

    it("strips accents and special characters", () => {
        expect(slugify("Antoine de Saint-Exupéry")).toBe(
            "antoine-de-saint-exupery",
        );
        expect(slugify("L'Étranger !")).toBe("letranger");
    });

    it("collapses consecutive separators", () => {
        expect(slugify("  Voyage   au bout -- de la nuit  ")).toBe(
            "voyage-au-bout-de-la-nuit",
        );
    });
});

// Risque : la complétion d'un auteur affichée diverge de celle qui accorde
// l'XP AUTHOR_COMPLETED.
describe("hasIncompleteInfo", () => {
    const auteurComplet = {
        firstname: "Albert",
        lastname: "Camus",
        birthDate: "1913-11-07",
        nationality: "fr",
        wikipediaUrl: "https://fr.wikipedia.org/wiki/Albert_Camus",
        biography: "Écrivain et philosophe français.",
    } as Author;

    it("accepte un auteur dont les quatre champs d'enrichissement sont remplis", () => {
        expect(hasIncompleteInfo(auteurComplet)).toBe(false);
    });

    it.each(["birthDate", "nationality", "wikipediaUrl", "biography"] as const)(
        "signale un auteur sans %s",
        (field) => {
            expect(
                hasIncompleteInfo({
                    ...auteurComplet,
                    [field]: undefined,
                } as Author),
            ).toBe(true);
            expect(
                hasIncompleteInfo({ ...auteurComplet, [field]: "" } as Author),
            ).toBe(true);
        },
    );

    it("ne tient pas compte des champs facultatifs", () => {
        // officialWebsite et books ne comptent pas dans la complétion.
        expect(
            hasIncompleteInfo({
                ...auteurComplet,
                officialWebsite: undefined,
            } as Author),
        ).toBe(false);
    });
});
