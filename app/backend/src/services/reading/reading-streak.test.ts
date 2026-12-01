import { addDays } from "../../utils/paris-date";
import {
    isRewardableDay,
    streakLengthUntil,
    streakMilestoneDays,
} from "./reading-streak";

function range(from: string, count: number): string[] {
    return Array.from({ length: count }, (_, i) => addDays(from, i));
}

// Risque : bonus de série accordé à tort, manqué, ou comblé par antidatage.
describe("streakMilestoneDays", () => {
    it("accorde le bonus au septième jour consécutif", () => {
        expect(
            streakMilestoneDays(range("2026-11-01", 7), "2026-11-07"),
        ).toEqual(["2026-11-07"]);
    });

    it("n'accorde rien avant le septième jour", () => {
        expect(
            streakMilestoneDays(range("2026-11-01", 6), "2026-11-06"),
        ).toEqual([]);
    });

    it("renvoie aussi le jalon de 14 jours", () => {
        expect(
            streakMilestoneDays(range("2026-11-01", 14), "2026-11-14"),
        ).toEqual(["2026-11-07", "2026-11-14"]);
    });

    it("repart de zéro après un trou", () => {
        const days = [...range("2026-11-01", 3), ...range("2026-11-05", 7)];
        expect(streakMilestoneDays(days, "2026-11-11")).toEqual(["2026-11-11"]);
    });

    it("un jour comblé par antidatage fusionne les séries et débloque le jalon", () => {
        const days = [
            ...range("2026-11-01", 3),
            ...range("2026-11-05", 4),
            "2026-11-04",
        ];
        expect(streakMilestoneDays(days, "2026-11-04")).toEqual(["2026-11-07"]);
    });

    it("traverse un changement de mois et d'année", () => {
        expect(
            streakMilestoneDays(range("2026-12-28", 7), "2027-01-03"),
        ).toEqual(["2027-01-03"]);
    });

    it("ignore les doublons", () => {
        const days = [...range("2026-11-01", 6), ...range("2026-11-01", 6)];
        expect(streakMilestoneDays(days, "2026-11-06")).toEqual([]);
    });
});

// Risque : XP de régularité accordée pour une date trop ancienne (antidatage).
describe("isRewardableDay", () => {
    const now = new Date("2026-11-29T23:30:00Z");

    it("accepte aujourd'hui et hier à l'heure de Paris", () => {
        expect(isRewardableDay("2026-11-30", now)).toBe(true);
        expect(isRewardableDay("2026-11-29", now)).toBe(true);
    });

    it("refuse avant-hier", () => {
        expect(isRewardableDay("2026-11-28", now)).toBe(false);
    });
});

// Risque : série annoncée au lecteur fausse (trou ignoré, jours futurs comptés).
describe("streakLengthUntil", () => {
    it("compte les jours consécutifs jusqu'au jour saisi, trou compris", () => {
        const days = [...range("2026-11-01", 2), ...range("2026-11-04", 3)];
        expect(streakLengthUntil(days, "2026-11-06")).toBe(3);
    });

    it("ne compte pas les jours postérieurs au jour saisi", () => {
        expect(streakLengthUntil(range("2026-11-01", 5), "2026-11-03")).toBe(3);
    });
});
