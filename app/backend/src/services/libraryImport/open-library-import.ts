import { LibraryImportRow } from "../../database/entities/libraryImport/library-import-row";
import { BookSearchResult } from "../../graphql/types/book-search-result";
import {
    OpenLibraryEdition,
    OpenLibraryWork,
    OpenLibraryWorkEditions,
} from "../../types/types";
import { ISBN13_PATTERN } from "../../utils/isbn";
import { logger } from "../../utils/logger";
import { CatalogueUnavailableError } from "../books/catalogue-unavailable";
import { workKey } from "../books/external-book-search";
import { OPEN_LIBRARY_LANGUAGES } from "../books/open-library.service";

const BASE_URL = "https://openlibrary.org";
/** Sans `editions.key`, Open Library laisse les éditions vides. */
const FIELDS =
    "key,title,author_name,isbn,first_publish_year,cover_i,subject,editions,editions.key,editions.title,editions.isbn,editions.language,editions.publisher,editions.cover_i";
/** Limite d'un client sans email de contact : une requête par seconde. */
const REQUEST_INTERVAL_MS = 1100;
const TIMEOUT_MS = 25_000;
const MINUTE_MS = 60_000;
/** Attente après une, deux, trois pannes de suite ou plus. */
const BACKOFF_MS = [MINUTE_MS, 10 * MINUTE_MS, 60 * MINUTE_MS];
const WORKS_LIMIT = 5;
const EDITIONS_LIMIT = 200;

type EditionResult = NonNullable<OpenLibraryWork["editions"]>["docs"][number];

const isbn13In = (isbns: string[] = []) =>
    isbns.find((isbn) => ISBN13_PATTERN.test(isbn));

function toResult(
    work: OpenLibraryWork,
    isbn13: string,
    edition?: EditionResult,
): BookSearchResult {
    const language = edition?.language?.[0];
    const cover = edition?.cover_i ?? work.cover_i;
    return {
        title: work.title,
        author: work.author_name?.[0],
        isbn13,
        year: work.first_publish_year,
        publisher: edition?.publisher?.[0],
        language: language && (OPEN_LIBRARY_LANGUAGES[language] ?? language),
        coverUrl: cover
            ? `https://covers.openlibrary.org/b/id/${cover}-M.jpg`
            : undefined,
        subjects: work.subject,
        isInDatabase: false,
        source: "open_library",
    };
}

/** Même titre (de l'œuvre ou de son édition) et même auteur que la ligne. */
export function isSameWork(
    row: { title: string; author: string },
    work: OpenLibraryWork,
): boolean {
    const wanted = workKey(row);
    const titles = [
        work.title,
        ...(work.editions?.docs ?? []).map(({ title }) => title),
    ];
    return (work.author_name ?? []).some((author) =>
        titles.some((title) => workKey({ title, author }) === wanted),
    );
}

/** 979-8 : surtout de l'autoédition, dont des rééditions de classiques. */
const SELF_PUBLISHED_PREFIX = "9798";

/**
 * ISBN-13 d'une édition du même titre, hors livre audio : la première d'un
 * éditeur, sinon une autoéditée.
 */
export function pickEditionIsbn(
    row: { title: string },
    editions: OpenLibraryEdition[],
): string | undefined {
    const wanted = workKey({ title: row.title });
    const isbns = editions
        .filter(
            (edition) =>
                workKey({ title: edition.title ?? "" }) === wanted &&
                !/audio/i.test(edition.physical_format ?? ""),
        )
        .flatMap((edition) => edition.isbn_13 ?? []);
    return (
        isbn13In(
            isbns.filter((isbn) => !isbn.startsWith(SELF_PUBLISHED_PREFIX)),
        ) ?? isbn13In(isbns)
    );
}

/**
 * Open Library pour les imports : requêtes espacées d'au moins une seconde,
 * et pause croissante tant que le service ne répond pas.
 */
export class OpenLibraryImport {
    private nextRequestAt = 0;
    private pausedUntil = 0;
    private failures = 0;

    isAvailable(): boolean {
        return Date.now() >= this.pausedUntil;
    }

    private async get<T>(path: string): Promise<T> {
        const wait = this.nextRequestAt - Date.now();
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
        try {
            const res = await fetch(`${BASE_URL}${path}`, {
                signal: AbortSignal.timeout(TIMEOUT_MS),
            });
            if (!res.ok) throw new Error(`statut ${res.status}`);
            const data = (await res.json()) as T;
            this.failures = 0;
            return data;
        } catch (error) {
            const pause =
                BACKOFF_MS[Math.min(this.failures, BACKOFF_MS.length - 1)];
            this.failures += 1;
            this.pausedUntil = Date.now() + pause;
            logger.warn(
                { err: error, pauseMs: pause },
                "Open Library indisponible, import en pause",
            );
            throw new CatalogueUnavailableError("Open Library indisponible");
        } finally {
            this.nextRequestAt = Date.now() + REQUEST_INTERVAL_MS;
        }
    }

    private async searchWorks(
        params: Record<string, string>,
    ): Promise<OpenLibraryWork[]> {
        const query = new URLSearchParams({ ...params, fields: FIELDS });
        const data = await this.get<{ docs: OpenLibraryWork[] }>(
            `/search.json?${query}`,
        );
        return data.docs;
    }

    async findByIsbns(isbns: string[]): Promise<Map<string, BookSearchResult>> {
        const works = await this.searchWorks({
            q: `isbn:(${isbns.join(" OR ")})`,
            limit: "100",
        });
        const known = new Map<string, BookSearchResult>();
        for (const isbn13 of isbns) {
            const work = works.find((w) => w.isbn?.includes(isbn13));
            if (!work) continue;
            const edition = work.editions?.docs.find((e) =>
                e.isbn?.includes(isbn13),
            );
            known.set(isbn13, toResult(work, isbn13, edition));
        }
        return known;
    }

    async findByWork(row: LibraryImportRow): Promise<BookSearchResult | null> {
        // Caractères de la syntaxe de recherche, qui feraient échouer la requête.
        const plain = (text: string) =>
            text.replace(/[^\p{L}\p{N}'’.,]+/gu, " ");
        const works = await this.searchWorks({
            title: plain(row.title),
            author: plain(row.author),
            limit: String(WORKS_LIMIT),
        });
        const work = works.find((candidate) => isSameWork(row, candidate));
        if (!work) return null;

        const [edition] = work.editions?.docs ?? [];
        const isbn13 = isbn13In(edition?.isbn);
        if (isbn13) return toResult(work, isbn13, edition);

        const { entries } = await this.get<OpenLibraryWorkEditions>(
            `${work.key}/editions.json?limit=${EDITIONS_LIMIT}`,
        );
        const otherIsbn = pickEditionIsbn(row, entries);
        if (!otherIsbn) return null;
        const source = entries.find((e) => e.isbn_13?.includes(otherIsbn));
        return {
            ...toResult(work, otherIsbn),
            publisher: source?.publishers?.[0],
            pageCount: source?.number_of_pages,
        };
    }
}
