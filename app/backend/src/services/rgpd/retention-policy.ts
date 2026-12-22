import { Roles, UserRole } from "../../types/types";

/** Journal d'activité conservé 13 mois glissants (mentions légales). */
export const ACTIVITY_RETENTION_MONTHS = 13;
/** Compte effacé après 3 ans sans visite (mentions légales). */
export const INACTIVITY_YEARS = 3;
/** Import de bibliothèque supprimé 30 jours après sa fin (mentions légales). */
const IMPORT_RETENTION_DAYS = 30;
/** Préavis par email avant l'effacement d'un compte inactif. */
export const INACTIVITY_NOTICE_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;
const NOTICE_MS = INACTIVITY_NOTICE_DAYS * DAY_MS;

type InactivityStep = "notify" | "erase" | null;

export type InactivityState = {
    role: UserRole;
    lastSeenAt: Date;
    inactivityNoticeSentAt: Date | null;
};

/**
 * Décale une date de `months` mois de calendrier (UTC), en se calant sur le
 * dernier jour du mois d'arrivée s'il est plus court (31 mars - 1 mois = 28
 * ou 29 février, pas 3 mars).
 */
function shiftMonths(date: Date, months: number): Date {
    const shifted = new Date(date.getTime());
    const day = shifted.getUTCDate();
    shifted.setUTCDate(1);
    shifted.setUTCMonth(shifted.getUTCMonth() + months);
    const lastDay = new Date(
        Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, 0),
    ).getUTCDate();
    shifted.setUTCDate(Math.min(day, lastDay));
    return shifted;
}

/** Les actions du journal antérieures à cette date sont purgées. */
export function activityCutoff(now: Date): Date {
    return shiftMonths(now, -ACTIVITY_RETENTION_MONTHS);
}

/** Les imports terminés avant cette date sont purgés. */
export function importCutoff(now: Date): Date {
    return new Date(now.getTime() - IMPORT_RETENTION_DAYS * DAY_MS);
}

/** Fin des trois ans d'absence comptés depuis la dernière visite. */
const inactivityDeadline = (lastSeenAt: Date): Date =>
    shiftMonths(lastSeenAt, INACTIVITY_YEARS * 12);

/**
 * Étape de la purge pour un compte : prévenir 30 jours avant les trois ans
 * d'absence, effacer une fois les trois ans atteints **et** le préavis vieux
 * de 30 jours (un préavis tardif, après une panne de la tâche, repousse
 * l'effacement). Jamais le compte admin, recréé au démarrage.
 */
export function inactivityStep(
    user: InactivityState,
    now: Date,
): InactivityStep {
    if (user.role === Roles.Admin) return null;
    const deadline = inactivityDeadline(user.lastSeenAt).getTime();

    if (!user.inactivityNoticeSentAt) {
        return now.getTime() >= deadline - NOTICE_MS ? "notify" : null;
    }
    const noticeOld =
        now.getTime() - user.inactivityNoticeSentAt.getTime() >= NOTICE_MS;
    return now.getTime() >= deadline && noticeOld ? "erase" : null;
}

/** Date d'effacement annoncée par un préavis envoyé à `now`. */
export function scheduledErasure(user: InactivityState, now: Date): Date {
    const deadline = inactivityDeadline(user.lastSeenAt).getTime();
    return new Date(Math.max(deadline, now.getTime() + NOTICE_MS));
}

/**
 * Préfiltre SQL : un compte vu après cette date n'a pas encore d'étape à
 * franchir (`inactivityStep` tranche ensuite compte par compte).
 */
export function inactivityCandidatesBefore(now: Date): Date {
    return shiftMonths(
        new Date(now.getTime() + NOTICE_MS),
        -INACTIVITY_YEARS * 12,
    );
}
