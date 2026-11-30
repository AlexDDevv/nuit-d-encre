import { AppError } from "../middlewares/error-handler";

const PARIS = "Europe/Paris";

/** Date du jour à Paris, au format `YYYY-MM-DD` des colonnes `date`. */
export function parisToday(now: Date = new Date()): string {
    // en-CA formate en AAAA-MM-JJ.
    return new Intl.DateTimeFormat("en-CA", { timeZone: PARIS }).format(now);
}

/** Année en cours à Paris (le défi de lecture bascule à minuit, heure de Paris). */
export function parisYear(now: Date = new Date()): number {
    return Number(parisToday(now).slice(0, 4));
}

/** Ajoute `n` jours (négatif pour reculer) à une date `YYYY-MM-DD`, sans fuseau. */
export function addDays(day: string, n: number): string {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + n);
    return date.toISOString().slice(0, 10);
}

/** Veille à Paris, au format `YYYY-MM-DD`. */
export function parisYesterday(now: Date = new Date()): string {
    return addDays(parisToday(now), -1);
}

/** Format des dates de lecture échangées avec le front (colonnes `date`). */
export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Une date de lecture ne peut pas tomber après aujourd'hui (heure de Paris). */
export function assertNotInFuture(
    day?: string | null,
    message = "La date de fin de lecture ne peut pas être dans le futur",
) {
    if (day && day > parisToday()) {
        throw new AppError(message, 400, "BadRequestError");
    }
}
