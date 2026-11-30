import { ReadingSession, ReadingSessionGroup } from "@/types/types";

/** Page maximale sans nombre de pages connu (miroir de READING_PAGE_MAX backend). */
export const READING_PAGE_MAX = 10000;

/** Note : borne de l'InputType backend. */
export const READING_NOTE_MAX_LENGTH = 2000;

/** Page maximale d'une séance : le nombre de pages du livre, sinon 10 000. */
export function maxPageFor(pageCount: number): number {
    return pageCount > 0 ? pageCount : READING_PAGE_MAX;
}

/**
 * Range les séances par lecture, la plus récente d'abord. L'ordre des séances
 * à l'intérieur d'une lecture est celui reçu du serveur.
 */
export function groupSessionsByReading(
    sessions: ReadingSession[],
): ReadingSessionGroup[] {
    const groups = new Map<number, ReadingSession[]>();
    for (const session of sessions) {
        const list = groups.get(session.readingNumber);
        if (list) list.push(session);
        else groups.set(session.readingNumber, [session]);
    }
    return [...groups.entries()]
        .sort(([a], [b]) => b - a)
        .map(([readingNumber, list]) => ({ readingNumber, sessions: list }));
}

/** Libellé d'une lecture : « 1re lecture », « Relecture », « 3e lecture »... */
export function readingLabel(n: number): string {
    if (n <= 1) return "1re lecture";
    if (n === 2) return "Relecture";
    return `${n}e lecture`;
}
