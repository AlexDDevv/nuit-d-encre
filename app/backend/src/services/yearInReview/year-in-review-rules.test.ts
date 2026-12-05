import {
    booksByMonth,
    isReviewYearOpen,
    latestReviewYear,
    longestStreakInYear,
    topByCount,
} from "./year-in-review-rules";

// Risque : un bilan ouvert trop tôt (avant le 1er décembre, heure de Paris)
// ou une année future, demandée à la main dans l'URL.
describe("disponibilité du bilan", () => {
    it("ouvre l'année en cours le 1er décembre à minuit, heure de Paris", () => {
        // 23 h 30 UTC le 30 novembre = 0 h 30 le 1er décembre à Paris.
        expect(latestReviewYear(new Date("2026-11-30T23:30:00Z"))).toBe(2026);
        expect(latestReviewYear(new Date("2026-11-30T22:30:00Z"))).toBe(2025);
    });

    it("garde l'année écoulée en janvier", () => {
        expect(latestReviewYear(new Date("2027-01-15T12:00:00Z"))).toBe(2026);
    });

    it("refuse une année future, antérieure à 2000 ou non entière", () => {
        const now = new Date("2026-12-05T12:00:00Z");
        expect(isReviewYearOpen(2026, now)).toBe(true);
        expect(isReviewYearOpen(2018, now)).toBe(true);
        expect(isReviewYearOpen(2027, now)).toBe(false);
        expect(isReviewYearOpen(1999, now)).toBe(false);
        expect(isReviewYearOpen(2026.5, now)).toBe(false);
        expect(isReviewYearOpen(2026, new Date("2026-11-15T12:00:00Z"))).toBe(
            false,
        );
    });
});

// Risque : une série à cheval sur deux années gonfle le bilan de l'année.
describe("longestStreakInYear", () => {
    it("ne compte que les jours de l'année demandée", () => {
        expect(
            longestStreakInYear(
                [
                    "2025-12-30",
                    "2025-12-31",
                    "2026-01-01",
                    "2026-01-02",
                    "2026-03-01",
                ],
                2026,
            ),
        ).toBe(2);
    });

    it("ignore les doublons et trouve la plus longue suite", () => {
        expect(
            longestStreakInYear(
                [
                    "2026-05-03",
                    "2026-05-01",
                    "2026-05-02",
                    "2026-05-02",
                    "2026-06-10",
                    "2026-06-11",
                ],
                2026,
            ),
        ).toBe(3);
        expect(longestStreakInYear([], 2026)).toBe(0);
    });
});

// Risque : un livre terminé le 31 décembre tombe dans le mauvais mois.
describe("booksByMonth", () => {
    it("répartit les dates de fin sur douze mois", () => {
        const months = booksByMonth(["2026-01-05", "2026-01-20", "2026-12-31"]);
        expect(months).toEqual([2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
    });
});

// Risque : un classement instable d'un chargement à l'autre (égalités).
describe("topByCount", () => {
    it("trie par compte puis par libellé, et garde les trois premiers", () => {
        const items = [
            { id: "b", name: "Bêta" },
            { id: "a", name: "Alpha" },
            { id: "c", name: "Gamma" },
            { id: "c", name: "Gamma" },
            { id: "d", name: "Delta" },
        ];
        const top = topByCount(
            items,
            (i) => i.id,
            (i) => i.name,
        );
        expect(top.map((t) => [t.item.name, t.count])).toEqual([
            ["Gamma", 2],
            ["Alpha", 1],
            ["Bêta", 1],
        ]);
    });
});
