import {
    ReadingProgressValue,
    ReadingReward,
    ReadingSession,
    ReadingSessionGroup,
    SessionFeedback,
} from "@/types/types";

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

const PARIS_DAY = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

/** Jour `YYYY-MM-DD` à l'heure de Paris (miroir de `parisToday` backend). */
export function parisDay(now: Date = new Date()): string {
    return PARIS_DAY.format(now);
}

/** Jour `YYYY-MM-DD` décalé de `delta` jours, sans passer par un fuseau. */
export function shiftDay(day: string, delta: number): string {
    const [y, m, d] = day.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d + delta));
    return date.toISOString().slice(0, 10);
}

/** Seules les séances d'aujourd'hui ou d'hier (Paris) rapportent de l'XP. */
export function isRewardableDay(day: string, now: Date = new Date()): boolean {
    const today = parisDay(now);
    return day === today || day === shiftDay(today, -1);
}

/** Message d'erreur de la page saisie, null si elle est valide. */
export function pageError(raw: string, pageCount: number): string | null {
    const max = maxPageFor(pageCount);
    const page = Number(raw);
    if (raw.trim() === "" || !Number.isInteger(page) || page < 1) {
        return `Indiquez une page entre 1 et ${max}.`;
    }
    if (page > max) {
        return pageCount > 0
            ? `Ce livre compte ${pageCount} pages : la page ne peut pas aller au-delà.`
            : `La page ne peut pas dépasser ${max}.`;
    }
    return null;
}

/** Avancement d'une lecture, null tant qu'aucune page n'est notée. */
export function readingProgress(
    page: number | null | undefined,
    pageCount: number,
): ReadingProgressValue | null {
    if (page == null || page < 1) return null;
    const percent =
        pageCount > 0
            ? Math.min(100, Math.round((page / pageCount) * 100))
            : null;
    return { page, total: pageCount, percent };
}

/**
 * Pages lues à chaque séance : écart avec la séance précédente de la même
 * lecture (la première part de 0). Les séances arrivent de la plus récente à
 * la plus ancienne ; une page en recul donne un écart négatif.
 */
export function sessionDeltas(sessions: ReadingSession[]): Map<string, number> {
    const deltas = new Map<string, number>();
    sessions.forEach((session, i) => {
        const older = sessions
            .slice(i + 1)
            .find((s) => s.readingNumber === session.readingNumber);
        deltas.set(session.id, session.page - (older?.page ?? 0));
    });
    return deltas;
}

/** « 29 nov. » dans l'année en cours, « 12 mars 2024 » sinon. */
export function formatSessionDay(day: string, now: Date = new Date()): string {
    const [y, m, d] = day.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const sameYear = y === Number(parisDay(now).slice(0, 4));
    return date.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: sameYear ? "short" : "long",
        ...(sameYear ? {} : { year: "numeric" }),
    });
}

/** « aujourd'hui », « hier » ou « le 27 nov. » pour rappeler la dernière séance. */
export function relativeSessionDay(
    day: string,
    now: Date = new Date(),
): string {
    const today = parisDay(now);
    if (day === today) return "aujourd'hui";
    if (day === shiftDay(today, -1)) return "hier";
    return `le ${formatSessionDay(day, now)}`;
}

/** Retour affiché après une saisie, selon l'XP gagnée et le jour de lecture. */
export function sessionFeedback({
    page,
    readOn,
    reward,
    progressed,
    bookTitle,
    now = new Date(),
}: {
    page: number;
    bookTitle?: string;
    readOn: string;
    reward?: ReadingReward | null;
    /** La page dépasse celle de la séance précédente. */
    progressed: boolean;
    now?: Date;
}): SessionFeedback {
    const noted = `Page ${page} notée`;
    const notedOn = bookTitle ? `${noted} · ${bookTitle}` : noted;
    if (reward && reward.xp > 0) {
        const streak = reward.streakDays;
        const weekReached = streak > 0 && streak % 7 === 0;
        if (weekReached) {
            return {
                tone: "reward",
                title: `+${reward.xp} XP · ${streak} jours de lecture d'affilée`,
                description:
                    streak === 7
                        ? "Une semaine entière à la chandelle."
                        : notedOn,
                week: true,
            };
        }
        return {
            tone: "reward",
            title:
                streak > 1
                    ? `+${reward.xp} XP · ${streak} jours d'affilée`
                    : `+${reward.xp} XP`,
            description: notedOn,
        };
    }
    if (!isRewardableDay(readOn, now)) {
        return {
            tone: "neutral",
            title: noted,
            description: "Pas d'XP pour une lecture datée de plus d'un jour.",
        };
    }
    return {
        tone: "neutral",
        title: noted,
        description: progressed
            ? "Votre jour de lecture était déjà compté."
            : undefined,
    };
}

/** Avertissement du retrait d'un livre : ses notes partent avec lui. */
/** Avertissement avant de retirer un livre de ses rayons, s'il porte des notes. */
export function shelfRemovalWarning(
    noteCount: number | null | undefined,
    readingNumber = 1,
): string | undefined {
    if (!noteCount) return undefined;
    return `${notesLossWarning(noteCount)} ${
        readingNumber > 1
            ? "Le carnet de lecture disparaît avec le livre, relectures comprises."
            : "Le carnet de lecture disparaît avec le livre."
    }`;
}

export function notesLossWarning(noteCount: number): string {
    return noteCount > 1
        ? `Vos ${noteCount} notes sur ce livre seront supprimées définitivement.`
        : "Votre note sur ce livre sera supprimée définitivement.";
}
