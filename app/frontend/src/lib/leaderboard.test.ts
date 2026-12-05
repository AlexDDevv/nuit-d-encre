import { describe, expect, it } from "vitest";
import { leaderboardFooter, tiedRanks } from "./leaderboard";

// Risque : des ex æquo ne sont pas signalés comme tels sur le podium.
describe("tiedRanks", () => {
    it("repère les rangs partagés", () => {
        const ranks = [1, 2, 2, 4, 5, 5, 5].map((rank) => ({ rank }));
        expect([...tiedRanks(ranks)]).toEqual([2, 5]);
    });
});

// Risque : le compte à rebours vers la remise à zéro mensuelle se décale d'un
// jour en fin de mois.
describe("leaderboardFooter", () => {
    it("annonce la prochaine remise à zéro mensuelle", () => {
        expect(leaderboardFooter("MONTH", new Date(2026, 10, 26, 12))).toBe(
            "Nouvelle joute le 1er décembre, dans 5 jours.",
        );
        expect(leaderboardFooter("MONTH", new Date(2026, 10, 30, 12))).toBe(
            "Nouvelle joute le 1er décembre, demain.",
        );
    });
});

// Risque : le pied de page suit le fuseau du navigateur alors que le back
// remet le classement à zéro à minuit, heure de Paris.
describe("leaderboardFooter à l'heure de Paris", () => {
    it("compte depuis le mois de Paris, pas celui du navigateur", () => {
        // 30 novembre 23 h 30 UTC = 1er décembre 0 h 30 à Paris.
        expect(
            leaderboardFooter("MONTH", new Date("2026-11-30T23:30:00Z")),
        ).toBe("Nouvelle joute le 1er janvier, dans 31 jours.");
    });
});
