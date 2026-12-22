import { describe, expect, it } from "vitest";
import { parseCsv, parseGoodreadsExport } from "./goodreadsCsv";

const TODAY = "2026-12-22";

const HEADERS = [
    "Book Id",
    "Title",
    "Author",
    "ISBN",
    "ISBN13",
    "My Rating",
    "Publisher",
    "Binding",
    "Number of Pages",
    "Year Published",
    "Date Read",
    "Exclusive Shelf",
];

/** Ligne d'export telle que Goodreads l'écrit, un livre lu par défaut. */
const DEFAULT_ROW: Record<string, string> = {
    "Book Id": "1",
    Title: "L'Étranger",
    Author: "Albert Camus",
    ISBN: '=""',
    ISBN13: '=""',
    "My Rating": "0",
    Publisher: "Gallimard",
    Binding: "Paperback",
    "Number of Pages": "184",
    "Year Published": "1972",
    "Date Read": "",
    "Exclusive Shelf": "read",
};

const quote = (cell: string) => `"${cell.replace(/"/g, '""')}"`;

function exportOf(...rows: Record<string, string>[]): string {
    return [
        HEADERS.join(","),
        ...rows.map((row) =>
            HEADERS.map((h) => quote({ ...DEFAULT_ROW, ...row }[h])).join(","),
        ),
    ].join("\n");
}

function parseOne(row: Record<string, string>) {
    const book = parseGoodreadsExport(exportOf(row), TODAY)?.books[0];
    if (!book) throw new Error("aucun livre lu");
    return book;
}

// Risque : une critique avec virgules, guillemets ou retours à la ligne décale
// les colonnes, et tous les livres suivants sont mal lus sans erreur visible.
describe("parseCsv", () => {
    it("garde virgules, guillemets doublés et retours à la ligne d'une cellule", () => {
        expect(parseCsv('a,"b, ""c""\nd",e\r\nf,,g\r\n')).toEqual([
            ["a", 'b, "c"\nd', "e"],
            ["f", "", "g"],
        ]);
    });

    it("lit la dernière ligne sans retour final et ignore les lignes vides", () => {
        expect(parseCsv("a,b\n\nc,")).toEqual([
            ["a", "b"],
            ["c", ""],
        ]);
    });
});

// Risque : la bibliothèque importée ne correspond pas au fichier (mauvais
// statut, fausse date, mauvais livre) sans que le lecteur le remarque.
describe("parseGoodreadsExport", () => {
    it("refuse un fichier qui n'est pas un export Goodreads", () => {
        expect(parseGoodreadsExport("Titre;Auteur\nDune;Herbert", TODAY)).toBe(
            null,
        );
    });

    it("lit les colonnes par leur nom, avec la marque d'ordre des octets", () => {
        const text =
            "\uFEFFExclusive Shelf,Author,Title\nto-read,Frank Herbert,Dune";
        expect(parseGoodreadsExport(text, TODAY)?.books).toEqual([
            {
                title: "Dune",
                author: "Frank Herbert",
                isbn13: null,
                status: "TO_READ",
                finishedAt: null,
                rating: null,
                pageCount: null,
                publisher: null,
                publishedYear: null,
            },
        ]);
    });

    it.each([
        ["read", "READ"],
        ["currently-reading", "READING"],
        ["to-read", "TO_READ"],
        ["etagere-perso", "TO_READ"],
    ])("traduit l'étagère %s en %s", (shelf, status) => {
        expect(parseOne({ "Exclusive Shelf": shelf }).status).toBe(status);
    });

    it("retire la série du titre, pas une autre parenthèse", () => {
        expect(
            parseOne({ Title: "Le Trône de fer  (Le Trône de fer, #1)" }).title,
        ).toBe("Le Trône de fer");
        expect(parseOne({ Title: "Poèmes (1919-1948)" }).title).toBe(
            "Poèmes (1919-1948)",
        );
    });

    it("réduit les espaces multiples du nom d'auteur", () => {
        expect(parseOne({ Author: "Pierre   Lemaitre " }).author).toBe(
            "Pierre Lemaitre",
        );
    });

    it("prend l'ISBN-13, et l'ISBN-10 converti à défaut", () => {
        expect(
            parseOne({ ISBN: '="080442957X"', ISBN13: '="9782070368228"' })
                .isbn13,
        ).toBe("9782070368228");
        expect(parseOne({ ISBN: '="207036822X"' }).isbn13).toBe(
            "9782070368228",
        );
    });

    it("ne date qu'un livre lu", () => {
        const date = { "Date Read": "2024/03/09" };
        expect(parseOne(date).finishedAt).toBe("2024-03-09");
        expect(
            parseOne({ ...date, "Exclusive Shelf": "currently-reading" })
                .finishedAt,
        ).toBeNull();
    });

    it("laisse sans date un livre lu à une date absente, future ou impossible", () => {
        expect(parseOne({ "Date Read": "" }).finishedAt).toBeNull();
        expect(parseOne({ "Date Read": "2026/12/23" }).finishedAt).toBeNull();
        expect(parseOne({ "Date Read": "2024/02/31" }).finishedAt).toBeNull();
    });

    it.each([
        ["0", null],
        ["0.25", 1],
        ["4.25", 4],
        ["4.75", 5],
        ["5.0", 5],
    ])("lit la note %s comme %s", (raw, rating) => {
        expect(parseOne({ "My Rating": raw }).rating).toBe(rating);
    });

    it("ignore le nombre de pages d'un livre audio", () => {
        const pages = { "Number of Pages": "10" };
        expect(
            parseOne({ ...pages, Binding: "Audio CD" }).pageCount,
        ).toBeNull();
        expect(parseOne({ ...pages, Binding: "Hardcover" }).pageCount).toBe(10);
    });

    it("compte les lignes sans titre ou sans auteur, et garde les autres", () => {
        const result = parseGoodreadsExport(
            exportOf({ Title: "" }, { Author: " " }, { Title: "Dune" }),
            TODAY,
        );
        expect(result?.unreadableCount).toBe(2);
        expect(result?.books.map((b) => b.title)).toEqual(["Dune"]);
    });

    it("lit la date d'ajout, qui date une note sans date de lecture", () => {
        const added = (date: string) =>
            parseGoodreadsExport(
                `Title,Author,Exclusive Shelf,Date Added\nDune,Frank Herbert,read,${date}`,
                TODAY,
            )?.books[0];

        expect(added("2019/05/02")?.addedOn).toBe("2019-05-02");
        expect(added("2019/05/02")?.finishedAt).toBeNull();
    });
});
