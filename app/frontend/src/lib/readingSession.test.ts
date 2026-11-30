import { describe, expect, it } from "vitest";
import { ReadingSession } from "@/types/types";
import { groupSessionsByReading, maxPageFor } from "./readingSession";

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
