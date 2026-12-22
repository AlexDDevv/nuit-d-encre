import { beforeEach, describe, expect, it } from "vitest";
import {
    PREVIEW_BOOK,
    SEARCH_EXTERNAL_BOOKS,
} from "@/graphql/book/book-search";
import { client } from "./client";

const ISBN = "9780692956083";

const googleResult = {
    __typename: "BookSearchResult",
    title: "Harpoon",
    author: "Corky Decker",
    isbn13: ISBN,
    year: 2017,
    publisher: null,
    language: "en",
    coverUrl: null,
    isInDatabase: false,
    source: "google_books",
};

// Risque (déjà vécu) : l'aperçu, fusion des deux catalogues, est écrasé dans le
// cache par le résultat de recherche du même ISBN, et change sous les yeux du
// lecteur.
describe("cache des livres externes", () => {
    beforeEach(() => client.cache.reset());

    it("garde l'aperçu intact quand une recherche ramène le même ISBN", () => {
        const preview = {
            ...googleResult,
            id: null,
            author: "Capt Corky Decker",
            authorId: null,
            authorBookCount: null,
            pageCount: 144,
            description: "Throwing a pole at a fish",
            sources: ["open_library", "google_books"],
        };
        client.cache.writeQuery({
            query: PREVIEW_BOOK,
            variables: { isbn13: ISBN },
            data: { previewBook: preview },
        });
        client.cache.writeQuery({
            query: SEARCH_EXTERNAL_BOOKS,
            variables: { query: "Harpoon" },
            data: { searchExternalBooks: [googleResult] },
        });

        const cached = client.cache.readQuery<{
            previewBook: { author: string; sources: string[] };
        }>({ query: PREVIEW_BOOK, variables: { isbn13: ISBN } });
        expect(cached?.previewBook).toMatchObject({
            author: "Capt Corky Decker",
            sources: ["open_library", "google_books"],
        });
    });
});
