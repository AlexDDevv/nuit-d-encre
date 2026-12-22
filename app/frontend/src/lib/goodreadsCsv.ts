import type {
    GoodreadsBook,
    GoodreadsExport,
    UserBookStatus,
} from "@/types/types";
import { toIsbn13 } from "./isbn";

/** Bornes du catalogue (titre, éditeur, pages, année) et de l'import (auteur). */
const TITLE_MAX_LENGTH = 255;
const AUTHOR_MAX_LENGTH = 200;
const PUBLISHER_MAX_LENGTH = 255;
const PAGE_COUNT_MAX = 50000;
const YEAR_MIN = 1000;
const YEAR_MAX = 9999;

const REQUIRED_COLUMNS = ["Title", "Author", "Exclusive Shelf"];

/** Une étagère exclusive créée par le lecteur vaut « à lire ». */
const STATUS_BY_SHELF: Record<string, UserBookStatus> = {
    read: "READ",
    "currently-reading": "READING",
    "to-read": "TO_READ",
};

/** Un champ entre guillemets (guillemets doublés compris) ou nu, et sa fin. */
const CSV_FIELD = /(?:"((?:[^"]|"")*)"|([^,\r\n]*))(,|\r?\n|\r|$)/y;

/** Cellules d'un texte CSV (RFC 4180), lignes vides ignorées. */
export function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    CSV_FIELD.lastIndex = 0;

    while (CSV_FIELD.lastIndex < text.length || row.length > 0) {
        const match = CSV_FIELD.exec(text);
        // Guillemets mal formés : la suite du fichier n'est plus fiable.
        if (!match) break;
        const [, quoted, bare, end] = match;
        row.push(quoted?.replace(/""/g, '"') ?? bare);
        if (end === ",") continue;
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
    }
    return rows;
}

function collapseSpaces(value: string): string {
    return value.replace(/\s+/g, " ").trim();
}

/** « Dune (Dune, #1) » → « Dune » : seule une parenthèse numérotée est une série. */
function withoutSeries(title: string): string {
    return title.replace(/\s*\([^()]*#[^()]*\)\s*$/, "") || title;
}

/** Goodreads écrit les ISBN `="978…"` pour qu'Excel les garde en texte. */
function readIsbn(cell: string): string | null {
    return toIsbn13(cell.replace(/[="]/g, ""));
}

/** « 2024/03/09 » → « 2024-03-09 » ; null si absente, impossible ou future. */
function readPastDate(cell: string, today: string): string | null {
    const match = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(cell.trim());
    if (!match) return null;
    const iso = match.slice(1).join("-");
    const date = new Date(`${iso}T00:00:00Z`);
    const exists =
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === iso;
    return exists && iso <= today ? iso : null;
}

/** Note décimale (« 4.75 ») arrondie à l'étoile ; 0 veut dire « pas de note ». */
function readRating(cell: string): number | null {
    const value = Number(cell);
    if (!(value > 0)) return null;
    return Math.min(5, Math.max(1, Math.round(value)));
}

function readInteger(cell: string, min: number, max: number): number | null {
    const value = Number(cell);
    return Number.isInteger(value) && value >= min && value <= max
        ? value
        : null;
}

/**
 * Livres d'un export Goodreads, ou `null` si le fichier n'en est pas un.
 * Seuls les champs utiles à l'import sont lus : critiques, notes privées et
 * étagères ne sortent pas du navigateur. `today` : AAAA-MM-JJ.
 */
export function parseGoodreadsExport(
    text: string,
    today: string,
): GoodreadsExport | null {
    const [header, ...rows] = parseCsv(text.replace(/^\uFEFF/, ""));
    if (!header || !REQUIRED_COLUMNS.every((name) => header.includes(name)))
        return null;

    const books: GoodreadsBook[] = [];
    for (const row of rows) {
        const cell = (name: string) => row[header.indexOf(name)] ?? "";

        const title = withoutSeries(collapseSpaces(cell("Title")));
        const author = collapseSpaces(cell("Author"));
        if (
            !title ||
            !author ||
            title.length > TITLE_MAX_LENGTH ||
            author.length > AUTHOR_MAX_LENGTH
        )
            continue;

        const status = STATUS_BY_SHELF[cell("Exclusive Shelf")] ?? "TO_READ";
        // Pages d'un livre audio : nombre de disques ou d'heures.
        const isAudio = /audi|mp3/i.test(cell("Binding"));

        books.push({
            title,
            author,
            isbn13: readIsbn(cell("ISBN13")) ?? readIsbn(cell("ISBN")),
            status,
            finishedAt:
                status === "READ"
                    ? readPastDate(cell("Date Read"), today)
                    : null,
            addedOn: readPastDate(cell("Date Added"), today) ?? undefined,
            rating: readRating(cell("My Rating")),
            pageCount: isAudio
                ? null
                : readInteger(cell("Number of Pages"), 1, PAGE_COUNT_MAX),
            publisher:
                collapseSpaces(cell("Publisher")).slice(
                    0,
                    PUBLISHER_MAX_LENGTH,
                ) || null,
            publishedYear: readInteger(
                cell("Year Published"),
                YEAR_MIN,
                YEAR_MAX,
            ),
        });
    }
    return { books, unreadableCount: rows.length - books.length };
}
