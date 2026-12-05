import { addDays, parisToday } from "../../utils/paris-date";

/** Première année pour laquelle un bilan peut être demandé. */
export const FIRST_REVIEW_YEAR = 2000;

/** Nombre de livres, auteurs ou genres retenus dans un classement du bilan. */
export const YEAR_TOP_SIZE = 3;

/**
 * Dernière année dont le bilan est ouvert : celle en cours à partir du 1er
 * décembre (heure de Paris), la précédente avant. Miroir : `lib/yearInReview.ts`.
 */
export function latestReviewYear(now: Date = new Date()): number {
    const [year, month] = parisToday(now).split("-").map(Number);
    return month === 12 ? year : year - 1;
}

/** Une année entière, de 2000 à la dernière année ouverte. */
export function isReviewYearOpen(
    year: number,
    now: Date = new Date(),
): boolean {
    return (
        Number.isInteger(year) &&
        year >= FIRST_REVIEW_YEAR &&
        year <= latestReviewYear(now)
    );
}

/** Plus longue suite de jours consécutifs (`YYYY-MM-DD`) tombant dans `year`. */
export function longestStreakInYear(
    days: readonly string[],
    year: number,
): number {
    const prefix = `${year}-`;
    const inYear = new Set(days.filter((day) => day.startsWith(prefix)));
    let longest = 0;
    for (const day of inYear) {
        // Ne démarre une suite qu'à son premier jour.
        if (inYear.has(addDays(day, -1))) continue;
        let length = 1;
        while (inYear.has(addDays(day, length))) length++;
        longest = Math.max(longest, length);
    }
    return longest;
}

/** Livres terminés par mois (janvier en premier), d'après leurs dates de fin. */
export function booksByMonth(finishedDays: readonly string[]): number[] {
    const months = Array<number>(12).fill(0);
    for (const day of finishedDays) months[Number(day.slice(5, 7)) - 1]++;
    return months;
}

/**
 * Regroupe les éléments par clé et garde les `limit` plus fréquents : compte
 * décroissant, puis libellé croissant pour un ordre stable.
 */
export function topByCount<T>(
    items: readonly T[],
    key: (item: T) => string,
    label: (item: T) => string,
    limit = YEAR_TOP_SIZE,
): { item: T; count: number }[] {
    const groups = new Map<string, { item: T; count: number }>();
    for (const item of items) {
        const group = groups.get(key(item));
        if (group) group.count++;
        else groups.set(key(item), { item, count: 1 });
    }
    return [...groups.values()]
        .sort(
            (a, b) =>
                b.count - a.count ||
                label(a.item).localeCompare(label(b.item), "fr"),
        )
        .slice(0, limit);
}
