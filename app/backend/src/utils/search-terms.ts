import { isbn10To13 } from "./isbn";
import { Brackets, WhereExpressionBuilder } from "typeorm";

/** Au-delà, les mots supplémentaires sont ignorés (une condition SQL par mot). */
export const MAX_SEARCH_TOKENS = 6;

const ISBN_INPUT = /^[\d\s-]{10,17}$/;

/**
 * Découpe une recherche en mots : chaque mot doit correspondre à au moins un
 * champ, ce qui permet « Victor Hugo » (prénom + nom) ou « hugo misérables »
 * (auteur + titre). Un ISBN saisi avec séparateurs reste un seul terme.
 */
export function searchTokens(query: string): string[] {
    const trimmed = query.trim();
    if (ISBN_INPUT.test(trimmed)) {
        const digits = trimmed.replace(/[-\s]/g, "");
        if (/^\d{10,13}$/.test(digits)) return [digits];
    }

    const seen = new Set<string>();
    const tokens: string[] = [];
    for (const word of trimmed.split(/\s+/)) {
        const key = word.toLowerCase();
        if (!word || seen.has(key)) continue;
        seen.add(key);
        tokens.push(word);
        if (tokens.length === MAX_SEARCH_TOKENS) break;
    }
    return tokens;
}

/** Motif ILIKE où « % », « _ » et « \ » saisis restent des caractères littéraux. */
export function likePattern(term: string, mode: "contains" | "prefix"): string {
    const escaped = term.replace(/[\\%_]/g, (c) => `\\${c}`);
    return mode === "prefix" ? `${escaped}%` : `%${escaped}%`;
}

/** En dessous, un mot n'est cherché qu'à l'identique (trop de faux amis). */
export const FUZZY_MIN_LENGTH = 4;

/**
 * Similarité de mot (pg_trgm) minimale pour accepter une faute de frappe :
 * aucune sous 4 lettres, 0,6 pour 4-5 lettres (un mot court ressemble vite
 * à un autre), 0,5 dès 6 lettres (une inversion, « tolkein », y tombe à 0,5).
 */
export function fuzzyThreshold(token: string): number | null {
    if (token.length < FUZZY_MIN_LENGTH) return null;
    return token.length >= 6 ? 0.5 : 0.6;
}

/** Texte comparé sans accents ni casse (fonction de la migration pg_trgm). */
function folded(expression: string): string {
    return `immutable_unaccent(lower(${expression}))`;
}

interface SearchColumns {
    /** Colonnes texte : chaque mot doit apparaître dans l'une d'elles. */
    text: string[];
    /** Colonne ISBN-13, comparée seulement à un ISBN complet. */
    isbn?: string;
}

/**
 * Ajoute au `where` la recherche `query` :
 * - un ISBN complet (10 ou 13) cherche ce seul livre ;
 * - sinon chaque mot doit apparaître dans au moins une colonne texte, à
 *   l'identique (sans accents ni casse) ou, à partir de 4 lettres, à une
 *   faute près (similarité de mot pg_trgm, seuil `fuzzyThreshold`) :
 *   « miserable » trouve « Les Misérables », « victr » trouve « Victor ».
 * `prefix` distingue les paramètres de deux appels sur la même requête.
 */
export function andWhereSearchMatches(
    qb: WhereExpressionBuilder,
    query: string,
    columns: SearchColumns,
    prefix = "tok",
): void {
    const isbn = columns.isbn ? isbnQuery(query) : null;
    if (columns.isbn && isbn) {
        qb.andWhere(`${columns.isbn} = :${prefix}Isbn`, {
            [`${prefix}Isbn`]: isbn,
        });
        return;
    }

    searchTokens(query).forEach((token, i) => {
        const like = `${prefix}${i}`;
        const word = `${prefix}${i}w`;
        const threshold = fuzzyThreshold(token);
        qb.andWhere(
            new Brackets((inner) => {
                for (const column of columns.text) {
                    inner.orWhere(
                        `unaccent(${column}) ILIKE unaccent(:${like})`,
                        { [like]: likePattern(token, "contains") },
                    );
                    if (threshold !== null) {
                        inner.orWhere(
                            `word_similarity(${folded(`:${word}`)}, ${folded(column)}) >= :${word}t`,
                            { [word]: token, [`${word}t`]: threshold },
                        );
                    }
                }
            }),
        );
    });
}

/**
 * ISBN complet (10 ou 13 caractères, séparateurs tolérés) ramené à son
 * ISBN-13, ou `null`. Seul un ISBN complet est cherché dans la colonne ISBN :
 * un nombre court (« 979 », « 1984 ») viserait sinon tout le catalogue.
 */
export function isbnQuery(query: string): string | null {
    const compact = query.trim().replace(/[-\s]/g, "").toUpperCase();
    if (/^\d{13}$/.test(compact)) return compact;
    if (/^\d{9}[\dX]$/.test(compact)) return isbn10To13(compact);
    return null;
}
