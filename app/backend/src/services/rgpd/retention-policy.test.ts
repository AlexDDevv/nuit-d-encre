import { Roles, UserRole } from "../../types/types";
import {
    activityCutoff,
    inactivityStep,
    InactivityState,
    scheduledErasure,
} from "./retention-policy";

const NOW = new Date("2026-12-04T10:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY_MS);
/** Trois ans de calendrier avant NOW. */
const THREE_YEARS_AGO = new Date("2023-12-04T10:00:00.000Z");

const state = (
    lastSeenAt: Date,
    inactivityNoticeSentAt: Date | null = null,
    role: UserRole = Roles.User,
): InactivityState => ({ role, lastSeenAt, inactivityNoticeSentAt });

// Risque : la purge efface une activité de moins de 13 mois (borne décalée,
// fin de mois mal gérée).
describe("activityCutoff", () => {
    it("remonte de 13 mois de calendrier", () => {
        expect(activityCutoff(NOW)).toEqual(
            new Date("2025-11-04T10:00:00.000Z"),
        );
    });

    it("se cale sur le dernier jour d'un mois plus court", () => {
        expect(activityCutoff(new Date("2026-03-31T08:00:00.000Z"))).toEqual(
            new Date("2025-02-28T08:00:00.000Z"),
        );
    });
});

// Risque : un compte est effacé sans préavis, trop tôt, ou celui de l'admin.
describe("inactivityStep", () => {
    it("ne fait rien pour un compte vu dans les trois ans moins le préavis", () => {
        expect(inactivityStep(state(daysAgo(365 * 2)), NOW)).toBeNull();
        expect(
            inactivityStep(
                state(new Date(THREE_YEARS_AGO.getTime() + 31 * DAY_MS)),
                NOW,
            ),
        ).toBeNull();
    });

    it("prévient un compte qui atteindra trois ans d'absence dans 30 jours", () => {
        expect(
            inactivityStep(
                state(new Date(THREE_YEARS_AGO.getTime() + 30 * DAY_MS)),
                NOW,
            ),
        ).toBe("notify");
    });

    it("ne prévient pas deux fois", () => {
        expect(
            inactivityStep(
                state(
                    new Date(THREE_YEARS_AGO.getTime() + 10 * DAY_MS),
                    daysAgo(20),
                ),
                NOW,
            ),
        ).toBeNull();
    });

    it("efface un compte absent depuis trois ans et prévenu depuis 30 jours", () => {
        expect(inactivityStep(state(THREE_YEARS_AGO, daysAgo(30)), NOW)).toBe(
            "erase",
        );
    });

    it("n'efface pas un compte jamais prévenu, même absent depuis plus de trois ans", () => {
        expect(inactivityStep(state(daysAgo(365 * 4)), NOW)).toBe("notify");
    });

    it("attend 30 jours après un préavis tardif", () => {
        expect(
            inactivityStep(state(daysAgo(365 * 4), daysAgo(29)), NOW),
        ).toBeNull();
    });

    it("ne touche jamais au compte admin", () => {
        expect(
            inactivityStep(
                state(daysAgo(365 * 4), daysAgo(60), Roles.Admin),
                NOW,
            ),
        ).toBeNull();
    });
});

// Risque : l'email annonce une date d'effacement fausse.
describe("scheduledErasure", () => {
    it("annonce les trois ans d'absence quand le préavis les précède de 30 jours", () => {
        const lastSeenAt = new Date(THREE_YEARS_AGO.getTime() + 30 * DAY_MS);
        expect(scheduledErasure(state(lastSeenAt), NOW)).toEqual(
            new Date("2027-01-03T10:00:00.000Z"),
        );
    });

    it("repousse à 30 jours après le préavis quand il arrive en retard", () => {
        expect(scheduledErasure(state(daysAgo(365 * 4)), NOW)).toEqual(
            new Date(NOW.getTime() + 30 * DAY_MS),
        );
    });
});
