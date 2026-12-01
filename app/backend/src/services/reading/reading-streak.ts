import { addDays, parisToday, parisYesterday } from "../../utils/paris-date";

/** Longueur d'une série qui rapporte le bonus (renouvelé tous les 7 jours). */
export const STREAK_LENGTH = 7;

/**
 * Jours qui valent le bonus de série dans la série de jours consécutifs
 * contenant `day` : le septième, le quatorzième, etc., en numérotant depuis
 * le premier jour de la série.
 */
export function streakMilestoneDays(
    rewardedDays: readonly string[],
    day: string,
): string[] {
    const days = new Set(rewardedDays);
    days.add(day);

    let start = day;
    while (days.has(addDays(start, -1))) start = addDays(start, -1);

    const milestones: string[] = [];
    let rank = 1;
    for (let d = start; days.has(d); d = addDays(d, 1), rank++) {
        if (rank % STREAK_LENGTH === 0) milestones.push(d);
    }
    return milestones;
}

/** Seuls aujourd'hui et hier (Paris) rapportent de l'XP de régularité. */
export function isRewardableDay(readOn: string, now: Date = new Date()) {
    return readOn === parisToday(now) || readOn === parisYesterday(now);
}

/** Nombre de jours consécutifs de la série qui se termine à `day` (inclus). */
export function streakLengthUntil(
    rewardedDays: readonly string[],
    day: string,
): number {
    const days = new Set(rewardedDays);
    days.add(day);
    let length = 0;
    for (let d = day; days.has(d); d = addDays(d, -1)) length++;
    return length;
}
