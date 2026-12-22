import { Author } from "../../database/entities/author/author";
import { LibraryImportRow } from "../../database/entities/libraryImport/library-import-row";
import { LibraryImportBookInput } from "../../graphql/inputs/create/libraryImport/import-library-input";
import { makeBook } from "../../test/factories";
import { ReadingStatus } from "../../types/types";
import {
    ImportMatch,
    matchCatalogue,
    planImport,
    ratingDate,
    toImportRow,
    isImportPaused,
} from "./import-plan";

const TODAY = "2026-12-22";

const makeInput = (
    overrides: Partial<LibraryImportBookInput> = {},
): LibraryImportBookInput => ({
    title: "Poèmes",
    author: "Paul Éluard",
    status: ReadingStatus.READ,
    ...overrides,
});

const makeRow = (overrides: Partial<LibraryImportRow> = {}) =>
    Object.assign(new LibraryImportRow(), {
        title: "Poèmes",
        author: "Paul Éluard",
        isbn13: null,
        status: ReadingStatus.READ,
        finishedAt: null,
        addedOn: null,
        rating: null,
        ...overrides,
    });

const bookBy = (id: string, title: string, author: string, isbn13 = id) => {
    const [firstname, lastname] = author.split(" ");
    return makeBook({
        id,
        title,
        isbn13,
        author: Object.assign(new Author(), { firstname, lastname }),
    });
};

// Risque : des centaines de lectures anciennes datées du jour, qui gonflent le
// défi et le bilan de l'année.
describe("toImportRow", () => {
    it("laisse sans date un livre lu que le fichier ne date pas", () => {
        const row = toImportRow(makeInput(), 0, TODAY);

        expect(row.status).toBe(ReadingStatus.READ);
        expect(row.finishedAt).toBeNull();
    });

    it("garde la date d'un livre lu, pas une date future ni celle d'un livre non lu", () => {
        const dated = (overrides: Partial<LibraryImportBookInput>) =>
            toImportRow(makeInput(overrides), 0, TODAY).finishedAt;

        expect(dated({ finishedAt: TODAY })).toBe(TODAY);
        expect(dated({ finishedAt: "2026-12-23" })).toBeNull();
        expect(
            dated({ finishedAt: TODAY, status: ReadingStatus.READING }),
        ).toBeNull();
    });
});

// Risque : le lecteur se retrouve avec le livre d'un autre auteur.
describe("matchCatalogue", () => {
    it("préfère l'ISBN au titre", () => {
        const row = makeRow({ isbn13: "9782070360024" });
        const sameTitle = bookBy("a", "Poèmes", "Paul Éluard");
        const sameIsbn = bookBy("b", "Poems", "Paul Eluard", "9782070360024");

        expect(matchCatalogue([row], [sameTitle, sameIsbn])).toEqual([
            { row, book: sameIsbn },
        ]);
    });

    it("rapproche titre et auteur sans tenir compte des accents ni de la ponctuation", () => {
        const row = makeRow({ title: "L'Etranger", author: "A. Camus" });
        const book = bookBy("a", "L’Étranger", "A Camus");

        expect(matchCatalogue([row], [book])).toEqual([{ row, book }]);
    });

    it("ne rapproche pas le même titre d'un autre auteur, ni un titre voisin", () => {
        const books = [
            bookBy("a", "Poèmes", "Jean Cocteau"),
            bookBy("b", "Poèmes choisis", "Paul Éluard"),
        ];

        expect(matchCatalogue([makeRow()], books)).toEqual([]);
    });
});

// Risque : un import écrase ou double ce que le lecteur a déjà saisi, ou rend
// publiques des notes qu'il n'a pas voulu reprendre.
describe("planImport", () => {
    const book = bookBy("a", "Poèmes", "Paul Éluard");
    const plan = (
        matches: ImportMatch[],
        overrides: Partial<Parameters<typeof planImport>[0]> = {},
    ) =>
        planImport({
            matches,
            ownedBookIds: new Set(),
            reviewedBookIds: new Set(),
            includeRatings: true,
            ...overrides,
        });

    it("ajoute le livre et sa note", () => {
        const match = { row: makeRow({ rating: 4 }), book };

        expect(plan([match])).toEqual({
            added: [match],
            alreadyThere: [],
            rated: [match],
        });
    });

    it("ne touche ni au livre déjà dans la bibliothèque ni à sa note", () => {
        const match = { row: makeRow({ rating: 4 }), book };

        expect(plan([match], { ownedBookIds: new Set(["a"]) })).toEqual({
            added: [],
            alreadyThere: [match],
            rated: [],
        });
    });

    it("garde la critique existante d'un livre ajouté", () => {
        const match = { row: makeRow({ rating: 4 }), book };
        const result = plan([match], { reviewedBookIds: new Set(["a"]) });

        expect(result.added).toEqual([match]);
        expect(result.rated).toEqual([]);
    });

    it("ne reprend pas les notes sans l'accord du lecteur", () => {
        const match = { row: makeRow({ rating: 4 }), book };

        expect(plan([match], { includeRatings: false }).rated).toEqual([]);
    });

    it("n'ajoute qu'une fois deux éditions qui mènent au même livre", () => {
        const first = { row: makeRow({ rating: 4 }), book };
        const second = { row: makeRow({ rating: 2 }), book };

        expect(plan([first, second])).toEqual({
            added: [first],
            alreadyThere: [second],
            rated: [first],
        });
    });
});

// Risque : toutes les notes reprises comptent comme critiques de l'année dans
// le bilan.
describe("ratingDate", () => {
    const now = new Date("2026-12-22T10:00:00Z");
    const day = (row: LibraryImportRow) =>
        ratingDate(row, now).toISOString().slice(0, 10);

    it("date la note de la lecture, sinon de l'ajout chez Goodreads, sinon du jour", () => {
        const both = { finishedAt: "2019-05-02", addedOn: "2018-01-01" };

        expect(day(makeRow(both))).toBe("2019-05-02");
        expect(day(makeRow({ addedOn: "2018-01-01" }))).toBe("2018-01-01");
        expect(day(makeRow())).toBe("2026-12-22");
    });
});

// Risque : le suivi annonce une panne pendant une recherche normale, ou se tait
// pendant des heures quand un catalogue ne répond plus.
describe("isImportPaused", () => {
    const NOW = new Date("2026-12-22T12:00:00.000Z");
    const minutesAgo = (n: number) => new Date(NOW.getTime() - n * 60_000);

    it("compte depuis la dernière réponse, sinon depuis le lancement", () => {
        const hourOld = { createdAt: minutesAgo(60), finishedAt: null };

        expect(
            isImportPaused({ ...hourOld, lastProgressAt: minutesAgo(1) }, NOW),
        ).toBe(false);
        expect(
            isImportPaused({ ...hourOld, lastProgressAt: minutesAgo(30) }, NOW),
        ).toBe(true);
        expect(isImportPaused({ ...hourOld, lastProgressAt: null }, NOW)).toBe(
            true,
        );
    });

    it("ne dit jamais en pause un import terminé", () => {
        expect(
            isImportPaused(
                {
                    createdAt: minutesAgo(600),
                    lastProgressAt: minutesAgo(500),
                    finishedAt: minutesAgo(500),
                },
                NOW,
            ),
        ).toBe(false);
    });
});
