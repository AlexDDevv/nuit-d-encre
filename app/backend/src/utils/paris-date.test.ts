import { addDays, parisToday, parisYear, parisYesterday } from "./paris-date";

// Risque : une lecture du 31 décembre au soir compte pour la mauvaise année du
// défi.
describe("dates à l'heure de Paris", () => {
    it("formate la date du jour en AAAA-MM-JJ", () => {
        expect(parisToday(new Date("2026-03-12T10:00:00Z"))).toBe("2026-03-12");
    });

    it("bascule d'année à minuit à Paris, pas en UTC", () => {
        // 23 h 30 UTC le 31 décembre = 0 h 30 à Paris le 1er janvier.
        const now = new Date("2026-12-31T23:30:00Z");
        expect(parisToday(now)).toBe("2027-01-01");
        expect(parisYear(now)).toBe(2027);
    });
});

// Risque : une série de lecture casse ou se prolonge à tort à cause d'un
// décalage d'un jour (fin de mois, année bissextile, minuit à Paris).
describe("calcul de jours", () => {
    afterEach(() => {
        jest.useRealTimers();
    });

    it("recule et avance sur les fins de mois, d'année et les bissextiles", () => {
        expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
        expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
        expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    });

    it("donne la veille à l'heure de Paris, pas en UTC", () => {
        jest.useFakeTimers().setSystemTime(new Date("2026-11-29T23:30:00Z"));
        expect(parisYesterday()).toBe("2026-11-29");
    });
});
