import { LibraryImportRow } from "../../database/entities/libraryImport/library-import-row";
import { BookSearchResult } from "../../graphql/types/book-search-result";
import { DailyBudget } from "../../utils/daily-budget";
import { CatalogueUnavailableError } from "../books/catalogue-unavailable";
import { workKey } from "../books/external-book-search";
import { googleBooks } from "../books/google-books.service";

/** Part du budget Google Books laissée aux imports, le reste à la recherche. */
const IMPORT_DAILY_LIMIT = 300;
const TIMEOUT_MS = 15_000;

/** Google Books pour les imports, en dernier recours. */
export class GoogleBooksImport {
    private readonly budget = new DailyBudget(IMPORT_DAILY_LIMIT);

    isAvailable(): boolean {
        return this.budget.hasRoom() && googleBooks.isAvailable();
    }

    async find(row: LibraryImportRow): Promise<BookSearchResult | null> {
        if (!this.budget.take())
            throw new CatalogueUnavailableError("Budget d'import épuisé");
        const signal = AbortSignal.timeout(TIMEOUT_MS);
        if (row.isbn13) {
            const [book] = await googleBooks.lookup(
                `isbn:${row.isbn13}`,
                signal,
            );
            return book ?? null;
        }
        const quoted = (text: string) => `"${text.replace(/"/g, " ")}"`;
        const books = await googleBooks.lookup(
            `intitle:${quoted(row.title)} inauthor:${quoted(row.author)}`,
            signal,
        );
        return books.find((book) => workKey(book) === workKey(row)) ?? null;
    }
}
