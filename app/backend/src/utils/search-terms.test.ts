import {
    fuzzyThreshold,
    isbnQuery,
    likePattern,
    MAX_SEARCH_TOKENS,
    searchTokens,
} from "./search-terms";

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

// Risque : un nombre court (« 979 », « 1984 ») remonte tous les livres dont
// l'ISBN le contient, ou un ISBN-10 collé ne trouve pas le livre stocké en
// ISBN-13.
describe("isbnQuery", () => {
    it("reconnaît un ISBN-13 saisi avec séparateurs", () => {
        expect(isbnQuery("978-2-07-036822-8")).toBe("9782070368228");
    });

    it("convertit un ISBN-10 en ISBN-13, clé de contrôle comprise", () => {
        expect(isbnQuery("2-07-036822-8")).toBe("9782070368228");
        expect(isbnQuery("080442957X")).toBe("9780804429573");
        expect(isbnQuery("0306406152")).toBe("9780306406157");
    });

    it("ne traite pas un nombre partiel comme un ISBN", () => {
        expect(isbnQuery("979")).toBeNull();
        expect(isbnQuery("1984")).toBeNull();
        expect(isbnQuery("97820703682")).toBeNull();
    });
});

// Risque : un mot court trouve n'importe quoi à une faute près (« paris »
// → « Si par une nuit… »), ou un mot long mal tapé (« tolkein ») ne trouve
// rien.
describe("fuzzyThreshold", () => {
    it("ne tolère aucune faute sous 4 lettres", () => {
        expect(fuzzyThreshold("nil")).toBeNull();
    });

    it("exige une forte ressemblance pour un mot de 4 ou 5 lettres", () => {
        expect(fuzzyThreshold("hugo")).toBe(0.6);
        expect(fuzzyThreshold("paris")).toBe(0.6);
    });

    it("tolère davantage à partir de 6 lettres (inversion de lettres)", () => {
        expect(fuzzyThreshold("tolkein")).toBe(0.5);
    });
});
