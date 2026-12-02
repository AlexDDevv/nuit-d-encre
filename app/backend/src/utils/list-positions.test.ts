import { reorderedPositions } from "./list-positions";

// Risque : un réordonnancement perd ou duplique un livre.
describe("reorderedPositions", () => {
    const current = ["a", "b", "c"];

    it("donne les positions 0…n-1 dans l'ordre demandé", () => {
        const positions = reorderedPositions(current, ["c", "a", "b"]);
        expect(positions && Object.fromEntries(positions)).toEqual({
            c: 0,
            a: 1,
            b: 2,
        });
    });

    it("refuse un ordre auquel il manque un livre", () => {
        expect(reorderedPositions(current, ["c", "a"])).toBeNull();
    });

    it("refuse un ordre qui contient un livre étranger à la liste", () => {
        expect(reorderedPositions(current, ["c", "a", "b", "z"])).toBeNull();
        expect(reorderedPositions(current, ["c", "a", "z"])).toBeNull();
    });

    it("refuse un ordre qui répète un livre", () => {
        expect(reorderedPositions(current, ["a", "a", "b"])).toBeNull();
    });
});
