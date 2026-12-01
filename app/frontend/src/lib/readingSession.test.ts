import { describe, expect, it } from "vitest";
import { ReadingSession } from "@/types/types";
import {
    formatSessionDay,
    groupSessionsByReading,
    maxPageFor,
    pageError,
    parisDay,
    sessionDeltas,
    sessionFeedback,
    shiftDay,
} from "./readingSession";

const session = (
    id: string,
    readingNumber: number,
    page = 10,
): ReadingSession => ({
    id,
    readingNumber,
    page,
    readOn: "2026-06-15",
    note: null,
    isShared: false,
    createdAt: "2026-06-15T12:00:00.000Z",
    updatedAt: "2026-06-15T12:00:00.000Z",
});

// Risque : borne de page décalée (livre importé sans nombre de pages) ou notes rangées sous la mauvaise lecture.
describe("maxPageFor", () => {
    it("retient le nombre de pages du livre", () => {
        expect(maxPageFor(412)).toBe(412);
    });

    it("retombe sur 10 000 quand le nombre de pages est inconnu", () => {
        expect(maxPageFor(0)).toBe(10000);
    });
});

describe("groupSessionsByReading", () => {
    it("range les lectures mélangées, la plus récente d'abord, ordre interne conservé", () => {
        const groups = groupSessionsByReading([
            session("a", 1),
            session("b", 2),
            session("c", 1),
            session("d", 2),
        ]);
        expect(
            groups.map((g) => [g.readingNumber, g.sessions.map((s) => s.id)]),
        ).toEqual([
            [2, ["b", "d"]],
            [1, ["a", "c"]],
        ]);
    });

    it("renvoie une liste vide sans séance", () => {
        expect(groupSessionsByReading([])).toEqual([]);
    });
});

// Risque : page hors bornes acceptée (refus serveur tardif) ou refusée à tort.
describe("pageError", () => {
    it("accepte la dernière page du livre", () => {
        expect(pageError("638", 638)).toBeNull();
    });

    it("refuse la page qui suit la dernière", () => {
        expect(pageError("639", 638)).toMatch(/638 pages/);
    });

    it("refuse une saisie vide ou nulle", () => {
        expect(pageError("", 638)).not.toBeNull();
        expect(pageError("0", 638)).not.toBeNull();
    });

    it("borne à 10 000 sans nombre de pages connu", () => {
        expect(pageError("10000", 0)).toBeNull();
        expect(pageError("10001", 0)).not.toBeNull();
    });
});

// Risque : pages lues comptées contre une séance d'une autre lecture.
describe("sessionDeltas", () => {
    it("mesure chaque séance contre la précédente de la même lecture", () => {
        const deltas = sessionDeltas([
            session("c", 2, 60),
            session("b", 2, 20),
            session("a", 1, 300),
        ]);
        expect(deltas.get("c")).toBe(40);
        expect(deltas.get("b")).toBe(20);
        expect(deltas.get("a")).toBe(300);
    });
});

// Risque : jour de Paris décalé autour de minuit, ou année omise pour une séance ancienne.
describe("dates du carnet", () => {
    it("prend le jour de Paris, pas celui de l'UTC", () => {
        expect(parisDay(new Date("2026-11-29T23:30:00Z"))).toBe("2026-11-30");
    });

    it("traverse un changement d'année", () => {
        expect(shiftDay("2027-01-01", -1)).toBe("2026-12-31");
    });

    it("affiche l'année d'une séance d'une autre année", () => {
        const now = new Date("2026-11-30T12:00:00Z");
        expect(formatSessionDay("2024-03-12", now)).toBe("12 mars 2024");
        expect(formatSessionDay("2026-11-29", now)).toBe("29 nov.");
    });
});

// Risque : XP annoncée à tort pour une lecture antidatée, ou série mal annoncée.
describe("sessionFeedback", () => {
    const now = new Date("2026-11-30T12:00:00Z");

    it("annonce l'XP et la série quand le serveur en accorde", () => {
        const feedback = sessionFeedback({
            page: 312,
            readOn: "2026-11-30",
            reward: { xp: 5, streakDays: 3 },
            progressed: true,
            now,
        });
        expect(feedback).toMatchObject({
            tone: "reward",
            title: "+5 XP · 3 jours d'affilée",
        });
    });

    it("signale la semaine complète au septième jour", () => {
        const feedback = sessionFeedback({
            page: 312,
            readOn: "2026-11-30",
            reward: { xp: 55, streakDays: 7 },
            progressed: true,
            now,
        });
        expect(feedback.week).toBe(true);
    });

    it("explique l'absence d'XP pour une lecture d'avant-hier", () => {
        const feedback = sessionFeedback({
            page: 248,
            readOn: "2026-11-28",
            reward: { xp: 0, streakDays: 0 },
            progressed: true,
            now,
        });
        expect(feedback.tone).toBe("neutral");
        expect(feedback.description).toMatch(/plus d'un jour/);
    });

    it("dit le jour déjà compté pour une seconde séance du jour", () => {
        const feedback = sessionFeedback({
            page: 330,
            readOn: "2026-11-29",
            reward: { xp: 0, streakDays: 0 },
            progressed: true,
            now,
        });
        expect(feedback.description).toMatch(/déjà compté/);
    });
});
