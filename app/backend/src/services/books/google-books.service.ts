import { BookSearchResult } from "../../graphql/types/book-search-result";
import { GoogleBooksResponse, GoogleBooksVolume } from "../../types/types";
import { logger } from "../../utils/logger";

const BASE_URL = "https://www.googleapis.com/books/v1/volumes";
const FIELDS =
    "items(volumeInfo/title,volumeInfo/authors,volumeInfo/publishedDate,volumeInfo/publisher,volumeInfo/pageCount,volumeInfo/description,volumeInfo/language,volumeInfo/categories,volumeInfo/imageLinks,volumeInfo/industryIdentifiers)";
const DAY_MS = 24 * 60 * 60 * 1000;
const QUOTA_PAUSE_MS = 60 * 60 * 1000;
/**
 * Sous le quota gratuit par défaut de Google Books (1 000 requêtes / jour par
 * projet), avec de la marge : la préprod partage la clé (même VPS) et le
 * compteur repart de zéro à chaque redémarrage du back.
 */
const DEFAULT_DAILY_LIMIT = 800;

interface GoogleBooksOptions {
    apiKey?: string;
    dailyLimit?: number;
    now?: () => number;
}

function parseDailyLimit(raw: string | undefined): number {
    const value = Number(raw);
    return Number.isInteger(value) && value >= 0 ? value : DEFAULT_DAILY_LIMIT;
}

function extractYear(date?: string): number | undefined {
    if (!date) return undefined;
    const year = parseInt(date.substring(0, 4), 10);
    return isNaN(year) ? undefined : year;
}

function normalize(volume: GoogleBooksVolume): BookSearchResult | null {
    const info = volume.volumeInfo;
    const isbn13 = info.industryIdentifiers?.find(
        (id) => id.type === "ISBN_13",
    )?.identifier;
    if (!isbn13) return null;

    return {
        title: info.title,
        author: info.authors?.[0],
        isbn13,
        year: extractYear(info.publishedDate),
        publisher: info.publisher,
        language: info.language,
        coverUrl: info.imageLinks?.thumbnail,
        pageCount: info.pageCount,
        description: info.description,
        subjects: info.categories,
        isInDatabase: false,
        source: "google_books",
    };
}

export class GoogleBooksService {
    private readonly apiKey?: string;
    private readonly dailyLimit: number;
    private readonly now: () => number;
    private windowStart = -Infinity;
    private used = 0;
    private pausedUntil = -Infinity;

    constructor(options: GoogleBooksOptions = {}) {
        this.apiKey = options.apiKey ?? process.env.GOOGLE_BOOKS_API_KEY;
        this.dailyLimit =
            options.dailyLimit ??
            parseDailyLimit(process.env.GOOGLE_BOOKS_DAILY_LIMIT);
        this.now = options.now ?? (() => Date.now());
    }

    /**
     * Consomme une requête du budget du jour (recherche, aperçu et import
     * confondus). `false` : budget épuisé ou Google a répondu « quota
     * dépassé » ; l'appelant se passe alors de Google Books.
     */
    private takeBudget(): boolean {
        const now = this.now();
        if (now < this.pausedUntil) return false;
        if (now - this.windowStart >= DAY_MS) {
            this.windowStart = now;
            this.used = 0;
        }
        if (this.used >= this.dailyLimit) return false;
        this.used += 1;
        return true;
    }

    /** Après un 429, plus d'appel jusqu'à la fin de la fenêtre. */
    private pauseAfterQuotaError(): void {
        this.pausedUntil = this.now() + QUOTA_PAUSE_MS;
    }

    private url(query: string): string {
        const key = this.apiKey
            ? `&key=${encodeURIComponent(this.apiKey)}`
            : "";
        return `${BASE_URL}?q=${query}${key}&fields=${FIELDS}`;
    }

    async search(
        query: string,
        limit: number,
        signal: AbortSignal,
    ): Promise<BookSearchResult[]> {
        if (!this.takeBudget()) return [];
        try {
            const url = `${this.url(encodeURIComponent(query))}&maxResults=${limit}`;
            const res = await fetch(url, { signal });
            if (res.status === 429) this.pauseAfterQuotaError();
            if (!res.ok) {
                logger.warn(
                    { query, status: res.status },
                    "Google Books : recherche refusée",
                );
                return [];
            }
            const data: GoogleBooksResponse = await res.json();
            return (data.items ?? [])
                .map(normalize)
                .filter((r): r is BookSearchResult => r !== null);
        } catch (error) {
            if (signal.aborted) {
                logger.warn({ query }, "Google Books : recherche expirée");
            } else {
                logger.warn(
                    { err: error, query },
                    "Google Books : recherche en échec",
                );
            }
            return [];
        }
    }

    async findByIsbn(isbn13: string): Promise<BookSearchResult | null> {
        if (!this.takeBudget()) return null;
        try {
            const res = await fetch(
                this.url(`isbn:${encodeURIComponent(isbn13)}`),
            );
            if (res.status === 429) this.pauseAfterQuotaError();
            if (!res.ok) return null;
            const data: GoogleBooksResponse = await res.json();
            const volume = data.items?.[0];
            if (!volume) return null;
            return normalize(volume);
        } catch (error) {
            logger.warn(
                { err: error, isbn13 },
                "Google Books : recherche par ISBN en échec",
            );
            return null;
        }
    }
}
