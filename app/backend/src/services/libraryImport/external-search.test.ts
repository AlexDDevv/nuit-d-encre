import { LibraryImportRow } from "../../database/entities/libraryImport/library-import-row";
import { BookSearchResult } from "../../graphql/types/book-search-result";
import { LibraryImportRowState } from "../../types/library-import";
import { CatalogueUnavailableError } from "../books/catalogue-unavailable";
import {
    ImportCatalogues,
    importedDetails,
    searchNextRows,
} from "./external-search";

const DUNE = "9782266320481";
const OTHER = "9782070368228";

const makeRow = (overrides: Partial<LibraryImportRow> = {}) =>
    Object.assign(new LibraryImportRow(), {
        title: "Dune",
        author: "Frank Herbert",
        isbn13: DUNE,
        pageCount: null,
        publisher: null,
        publishedYear: null,
        state: LibraryImportRowState.PENDING,
        unknownToOpenLibrary: false,
        attempts: 0,
        ...overrides,
    });

const result = (
    overrides: Partial<BookSearchResult> = {},
): BookSearchResult => ({
    title: "Dune",
    isbn13: DUNE,
    isInDatabase: false,
    ...overrides,
});

const down = async () => {
    throw new CatalogueUnavailableError("panne");
};

/** Catalogues qui ne connaissent rien, sauf ce que le test précise. */
function makeCatalogues(
    openLibrary: Partial<ImportCatalogues["openLibrary"]> = {},
    google: Partial<NonNullable<ImportCatalogues["google"]>> | null = {},
): ImportCatalogues {
    return {
        openLibrary: {
            isAvailable: () => true,
            findByIsbns: async () => new Map(),
            findByWork: async () => null,
            ...openLibrary,
        },
        google: google && {
            isAvailable: () => true,
            find: async () => null,
            ...google,
        },
    };
}

// Risque : une panne ou un quota épuisé fait passer un livre pour introuvable,
// et le lecteur le perd sans le savoir.
describe("searchNextRows", () => {
    it("laisse en attente un livre quand Open Library est en panne", async () => {
        const row = makeRow();
        await searchNextRows([row], makeCatalogues({ findByIsbns: down }));

        expect(row.state).toBe(LibraryImportRowState.PENDING);
        expect(row.unknownToOpenLibrary).toBe(false);
        expect(row.attempts).toBe(1);
    });

    it("passe la main à Google Books quand Open Library ne connaît pas le livre", async () => {
        const row = makeRow();
        const catalogues = makeCatalogues({}, { find: async () => result() });

        const first = await searchNextRows([row], catalogues);
        expect(first.found).toEqual([]);
        expect(row.state).toBe(LibraryImportRowState.PENDING);

        const second = await searchNextRows([row], catalogues);
        expect(second.found.map((f) => f.row)).toEqual([row]);
    });

    it("laisse en attente un livre quand Google Books est en panne ou sans budget", async () => {
        const failing = makeRow({ unknownToOpenLibrary: true });
        await searchNextRows([failing], makeCatalogues({}, { find: down }));
        expect(failing.state).toBe(LibraryImportRowState.PENDING);

        const waiting = makeRow({ unknownToOpenLibrary: true });
        const { searched } = await searchNextRows(
            [waiting],
            makeCatalogues({}, { isAvailable: () => false }),
        );
        expect(searched).toEqual([]);
        expect(waiting.state).toBe(LibraryImportRowState.PENDING);
    });

    it("déclare introuvable un livre inconnu des deux catalogues", async () => {
        const row = makeRow({ unknownToOpenLibrary: true });
        await searchNextRows([row], makeCatalogues());

        expect(row.state).toBe(LibraryImportRowState.NOT_FOUND);
    });

    it("se passe de Google Books sans clé d'API", async () => {
        const row = makeRow({ unknownToOpenLibrary: true });
        await searchNextRows([row], makeCatalogues({}, null));

        expect(row.state).toBe(LibraryImportRowState.NOT_FOUND);
    });

    it("cherche ensemble les livres à ISBN et sépare trouvés et inconnus", async () => {
        const known = makeRow();
        const unknown = makeRow({ isbn13: OTHER, title: "1984" });
        const { found } = await searchNextRows(
            [known, unknown],
            makeCatalogues({
                findByIsbns: async () => new Map([[DUNE, result()]]),
            }),
        );

        expect(found.map((f) => f.row)).toEqual([known]);
        expect(known.unknownToOpenLibrary).toBe(false);
        expect(unknown.unknownToOpenLibrary).toBe(true);
    });

    it("continue avec Google Books pendant une panne d'Open Library", async () => {
        const blocked = makeRow({ isbn13: null });
        const ready = makeRow({ unknownToOpenLibrary: true });
        const { searched } = await searchNextRows(
            [blocked, ready],
            makeCatalogues({ isAvailable: () => false }),
        );

        expect(searched).toEqual([ready]);
    });

    it("ne retient pas un résultat sans ISBN, que le catalogue exige", async () => {
        const row = makeRow({ isbn13: null });
        const { found } = await searchNextRows(
            [row],
            makeCatalogues({
                findByWork: async () => result({ isbn13: undefined }),
            }),
        );

        expect(found).toEqual([]);
        expect(row.unknownToOpenLibrary).toBe(true);
    });
});

// Risque : la fiche créée pour tous porte le titre ou la langue d'une autre
// édition que celle du lecteur.
describe("importedDetails", () => {
    it("garde titre, auteur et ISBN du fichier, pas ceux de l'œuvre", () => {
        const row = makeRow({
            title: "1984",
            author: "George Orwell",
            isbn13: OTHER,
        });
        const details = importedDetails(
            row,
            result({
                title: "Nineteen Eighty-Four",
                author: "Eric Blair",
                isbn13: "9780451524935",
            }),
        );

        expect(details).toMatchObject({
            title: "1984",
            author: "George Orwell",
            isbn13: OTHER,
        });
    });

    it("complète la source avec le fichier, sans l'écraser", () => {
        const row = makeRow({ pageCount: 900, publisher: "Pocket" });

        expect(
            importedDetails(row, result({ publisher: "Robert Laffont" })),
        ).toMatchObject({ pageCount: 900, publisher: "Robert Laffont" });
    });

    it("déduit la langue de l'ISBN avant de croire la source", () => {
        const language = (isbn13: string, source?: string) =>
            importedDetails(
                makeRow({ isbn13 }),
                result({ isbn13, language: source }),
            ).language;

        expect(language(DUNE, "en")).toBe("fr");
        expect(language("9780553588484")).toBe("en");
        expect(language("9788445073735", "es")).toBe("es");
    });
});
