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

/**
 * Ajoute au `where` : chaque mot apparaît (sans accents ni casse) dans au
 * moins une des colonnes. `prefix` distingue les paramètres de deux appels
 * sur la même requête.
 */
export function andWhereTokensMatch(
    qb: WhereExpressionBuilder,
    tokens: string[],
    columns: string[],
    prefix = "tok",
): void {
    tokens.forEach((token, i) => {
        const param = `${prefix}${i}`;
        qb.andWhere(
            new Brackets((inner) => {
                for (const column of columns) {
                    inner.orWhere(
                        `unaccent(${column}) ILIKE unaccent(:${param})`,
                        { [param]: likePattern(token, "contains") },
                    );
                }
            }),
        );
    });
}
