import { BookSearchResult } from "../../graphql/types/book-search-result";
import { mergeIsbnLookup } from "./isbn-lookup";

const openLibrary: BookSearchResult = {
    title: "L'Écume des jours",
    author: "Boris Vian",
    isbn13: "9782253140870",
    year: 1947,
    publisher: "Le Livre de Poche",
    language: "fr",
    isInDatabase: false,
    source: "open_library",
};

const googleBooks: BookSearchResult = {
    title: "L'ecume des jours",
    author: "Vian",
    isbn13: "9782253140870",
    coverUrl: "https://books.google.com/cover.jpg",
    description: "Colin rencontre Chloé.",
    pageCount: 320,
    isInDatabase: false,
    source: "google_books",
};

// Risque : l'import enregistre moins que ce que la prévisualisation a montré
// (couverture, résumé, pages d'une seule source), et le livre arrive
// incomplet alors que l'autre source avait l'information.
describe("mergeIsbnLookup", () => {
    it("complète les champs absents d'Open Library par ceux de Google Books, Open Library gardant la priorité", () => {
        expect(
            mergeIsbnLookup(openLibrary, googleBooks, "9782253140870"),
        ).toEqual({
            ...openLibrary,
            coverUrl: googleBooks.coverUrl,
            description: googleBooks.description,
            pageCount: 320,
        });
    });

    it("réunit les étiquettes de genre des deux sources", () => {
        expect(
            mergeIsbnLookup(
                { ...openLibrary, subjects: ["French fiction"] },
                { ...googleBooks, subjects: ["Science fiction"] },
                "9782253140870",
            )?.subjects,
        ).toEqual(["French fiction", "Science fiction"]);
    });

    it("garde la couverture d'Open Library quand les deux en ont une", () => {
        const withCover = {
            ...openLibrary,
            coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
        };
        expect(
            mergeIsbnLookup(withCover, googleBooks, "9782253140870")?.coverUrl,
        ).toBe(withCover.coverUrl);
    });

    it("se contente de Google Books quand Open Library ne connaît pas le livre", () => {
        expect(mergeIsbnLookup(null, googleBooks, "9782253140870")).toEqual(
            googleBooks,
        );
    });

    it("ne renvoie rien quand aucune source ne connaît le livre", () => {
        expect(mergeIsbnLookup(null, null, "9782253140870")).toBeNull();
    });
});
