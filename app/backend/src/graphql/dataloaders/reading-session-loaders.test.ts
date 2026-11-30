import { alignByKey } from "./reading-session-loaders";

// Risque : les valeurs d'un lot SQL sont attribuées à la mauvaise entrée ou une absence devient 0.
describe("alignByKey", () => {
    it("conserve l'ordre des clés et renvoie le repli pour une clé absente", () => {
        const rows = [
            { userBookId: "b", value: 12 },
            { userBookId: "a", value: 0 },
        ];
        expect(alignByKey(["a", "c", "b"], rows, null)).toEqual([0, null, 12]);
    });
});
