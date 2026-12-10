import { describe, expect, it } from "vitest";
import { likersLabel } from "./likers";

// Risque : un compte décalé de un (« et 1 autres », lecteur nommé compté deux fois).
describe("likersLabel", () => {
    it("nomme un seul lecteur", () =>
        expect(likersLabel(["Élise"], 1)).toBe("Aimé par Élise"));
    it("nomme deux lecteurs", () =>
        expect(likersLabel(["Élise", "Marc"], 2)).toBe(
            "Aimé par Élise et Marc",
        ));
    it("compte les autres au-delà des nommés", () =>
        expect(likersLabel(["Élise", "Marc"], 3)).toBe(
            "Aimé par Élise, Marc et 1 autre",
        ));
    it("met « autres » au pluriel", () =>
        expect(likersLabel(["Élise", "Marc"], 4)).toBe(
            "Aimé par Élise, Marc et 2 autres",
        ));
});
