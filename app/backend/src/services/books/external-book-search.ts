import { BookSearchResult } from "../../graphql/types/book-search-result";
import { tryRateLimit } from "../../middlewares/rate-limiter";
import { isbnQuery } from "../../utils/search-terms";

export type ExternalSource = (
    query: string,
    limit: number,
    signal: AbortSignal,
) => Promise<BookSearchResult[]>;

/** Catalogue externe interrogeable en plein texte et par ISBN exact. */
export interface IsbnSearchableCatalogue {
    search: ExternalSource;
    findByIsbn: (isbn13: string) => Promise<BookSearchResult | null>;
}

/**
 * Source qui cherche un ISBN complet (10 ou 13, séparateurs tolérés) par
 * recherche exacte : la recherche plein texte des catalogues ne retrouve pas
 * un numéro de façon fiable. Tout le reste part en plein texte.
 */
export function isbnAwareSource(
    catalogue: IsbnSearchableCatalogue,
): ExternalSource {
    return async (query, limit, signal) => {
        const isbn13 = isbnQuery(query);
        if (!isbn13) return catalogue.search(query, limit, signal);
        const found = await catalogue.findByIsbn(isbn13);
        return found ? [found] : [];
    };
}

/** Résultats demandés à chaque source (une partie est écartée faute d'ISBN-13). */
const PER_SOURCE_LIMIT = 10;
// Open Library répond régulièrement en 4-8s : un timeout trop court
// avorte la quasi-totalité des recherches externes.
const TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;

function normalizeText(value: string | undefined): string {
    return (value ?? "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
}

/** Sans accents, casse ni ponctuation : « Notre-Dame » vaut « notre dame ». */
function looseText(value: string | undefined): string {
    return normalizeText(value?.replace(/[^\p{L}\p{N}]+/gu, " "));
}

/** Clé d'œuvre : deux éditions d'un même titre du même auteur se confondent. */
function workKey(book: BookSearchResult): string {
    return `${looseText(book.title)}|${looseText(book.author)}`;
}

/**
 * Fusionne les sources en les alternant (chacune représentée en tête),
 * éditions françaises d'abord, et garde une seule édition par ISBN et par
 * œuvre (la française quand il y en a une).
 */
export function mergeExternalResults(
    sources: BookSearchResult[][],
): BookSearchResult[] {
    const french = sources.map((s) => s.filter((b) => b.language === "fr"));
    const others = sources.map((s) => s.filter((b) => b.language !== "fr"));
    return dedupeInterleaved([...interleave(french), ...interleave(others)]);
}

function interleave(sources: BookSearchResult[][]): BookSearchResult[] {
    const out: BookSearchResult[] = [];
    const longest = Math.max(0, ...sources.map((s) => s.length));
    for (let i = 0; i < longest; i++) {
        for (const source of sources) if (source[i]) out.push(source[i]);
    }
    return out;
}

function dedupeInterleaved(results: BookSearchResult[]): BookSearchResult[] {
    const isbns = new Set<string>();
    const works = new Set<string>();
    return results.filter((book) => {
        const key = workKey(book);
        if (!book.isbn13 || isbns.has(book.isbn13) || works.has(key))
            return false;
        isbns.add(book.isbn13);
        works.add(key);
        return true;
    });
}

/** Retire les résultats externes déjà présents en base (ISBN ou œuvre). */
export function excludeKnownBooks(
    results: BookSearchResult[],
    known: BookSearchResult[],
): BookSearchResult[] {
    const isbns = new Set(known.map((b) => b.isbn13).filter(Boolean));
    const works = new Set(known.map(workKey));
    return results.filter(
        (b) => !isbns.has(b.isbn13) && !works.has(workKey(b)),
    );
}

interface CacheEntry {
    results: BookSearchResult[];
    expiresAt: number;
}

interface ExternalBookSearchOptions {
    sources: ExternalSource[];
    /** Budget d'appels : `false` = recherche externe refusée pour ce client. */
    allow: (ip: string) => boolean;
    now?: () => number;
    ttlMs?: number;
    maxEntries?: number;
}

/**
 * Recherche dans les catalogues externes, protégée contre le spam : une
 * requête déjà faite (par n'importe qui) est servie depuis le cache sans
 * consommer de budget ; sinon le budget par IP et le plafond global décident.
 */
export class ExternalBookSearch {
    private readonly cache = new Map<string, CacheEntry>();
    private readonly now: () => number;
    private readonly ttlMs: number;
    private readonly maxEntries: number;

    constructor(private readonly options: ExternalBookSearchOptions) {
        this.now = options.now ?? (() => Date.now());
        this.ttlMs = options.ttlMs ?? CACHE_TTL_MS;
        this.maxEntries = options.maxEntries ?? CACHE_MAX_ENTRIES;
    }

    async search(query: string, ip: string): Promise<BookSearchResult[]> {
        const key = normalizeText(query);
        const cached = this.cache.get(key);
        if (cached && cached.expiresAt > this.now()) return cached.results;
        if (cached) this.cache.delete(key);

        if (!this.options.allow(ip)) return [];

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
        try {
            const settled = await Promise.allSettled(
                this.options.sources.map((source) =>
                    source(query.trim(), PER_SOURCE_LIMIT, controller.signal),
                ),
            );
            const results = mergeExternalResults(
                settled.map((s) => (s.status === "fulfilled" ? s.value : [])),
            );
            // Une réponse vide est le plus souvent une panne ou un délai
            // dépassé : ne pas la figer pour la durée du cache.
            if (results.length > 0) this.remember(key, results);
            return results;
        } finally {
            clearTimeout(timeoutId);
        }
    }

    private remember(key: string, results: BookSearchResult[]): void {
        if (this.cache.size >= this.maxEntries) {
            const oldest = this.cache.keys().next().value;
            if (oldest !== undefined) this.cache.delete(oldest);
        }
        this.cache.set(key, { results, expiresAt: this.now() + this.ttlMs });
    }
}

/** Budget par IP puis plafond global (quota partagé des API externes). */
export function allowExternalBookSearch(ip: string): boolean {
    return (
        tryRateLimit("externalBookSearch", ip) &&
        tryRateLimit("externalBookSearchGlobal", "all")
    );
}
