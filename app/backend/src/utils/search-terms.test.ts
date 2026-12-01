import { likePattern, MAX_SEARCH_TOKENS, searchTokens } from "./search-terms";

// Risque : une recherche « prénom nom » ou « auteur titre » ne trouve rien,
// car la requête entière est comparée à chaque champ séparément.
describe("searchTokens", () => {
    it("découpe la requête en mots pour que chacun puisse viser un champ différent", () => {
        expect(searchTokens("  Victor   Hugo ")).toEqual(["Victor", "Hugo"]);
    });

    it("garde un ISBN saisi avec tirets ou espaces comme un seul terme sans séparateur", () => {
        expect(searchTokens("978-2-07-036822-8")).toEqual(["9782070368228"]);
        expect(searchTokens("978 2 07 036822 8")).toEqual(["9782070368228"]);
    });

    it("ignore les doublons sans tenir compte de la casse", () => {
        expect(searchTokens("Hugo hugo")).toEqual(["Hugo"]);
    });

    it("borne le nombre de termes (chaque terme ajoute une condition SQL)", () => {
        const query = Array.from({ length: 20 }, (_, i) => `mot${i}`).join(" ");
        expect(searchTokens(query)).toHaveLength(MAX_SEARCH_TOKENS);
    });
});

// Risque : « % » ou « _ » saisis deviennent des jokers SQL et la recherche
// renvoie tout le catalogue.
describe("likePattern", () => {
    it("échappe les jokers LIKE saisis par l'utilisateur", () => {
        expect(likePattern("100%_vrai\\", "contains")).toBe(
            "%100\\%\\_vrai\\\\%",
        );
    });

    it("n'ajoute le joker qu'en fin de motif pour un préfixe", () => {
        expect(likePattern("Les", "prefix")).toBe("Les%");
    });
});
