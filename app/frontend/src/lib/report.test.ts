import { describe, expect, it } from "vitest";
import {
    REPORT_DETAILS_MAX_LENGTH,
    canSubmitReport,
    isResetUserName,
    reasonsFor,
} from "./report";

// Risque : un motif proposé que l'API refuse (400 à l'envoi), ou un motif
// utile absent (« Informations erronées » sur une fiche).
describe("reasonsFor", () => {
    it("réserve « Informations erronées » aux fiches du catalogue", () => {
        expect(reasonsFor("BOOK")).toContain("WRONG_INFO");
        expect(reasonsFor("AUTHOR")).toContain("WRONG_INFO");
        expect(reasonsFor("REVIEW")).not.toContain("WRONG_INFO");
        expect(reasonsFor("PROFILE")).not.toContain("WRONG_INFO");
    });

    it("ne propose pas le divulgâchage pour une fiche ni un profil", () => {
        expect(reasonsFor("BOOK")).not.toContain("UNMARKED_SPOILER");
        expect(reasonsFor("AUTHOR")).not.toContain("UNMARKED_SPOILER");
        expect(reasonsFor("PROFILE")).not.toContain("UNMARKED_SPOILER");
        expect(reasonsFor("READING_NOTE")).toContain("UNMARKED_SPOILER");
    });
});

// Risque : un envoi que l'API refusera (« Autre » sans précision, précision
// trop longue), ou un envoi bloqué à tort.
describe("canSubmitReport", () => {
    it("exige un motif", () => {
        expect(canSubmitReport(null, "")).toBe(false);
    });

    it("exige une précision pour « Autre », espaces seuls compris", () => {
        expect(canSubmitReport("OTHER", "   ")).toBe(false);
        expect(canSubmitReport("OTHER", "Citation inventée.")).toBe(true);
    });

    it("laisse la précision facultative pour les autres motifs", () => {
        expect(canSubmitReport("SPAM", "")).toBe(true);
    });

    it("refuse une précision au-delà de la borne", () => {
        const max = "a".repeat(REPORT_DETAILS_MAX_LENGTH);
        expect(canSubmitReport("SPAM", max)).toBe(true);
        expect(canSubmitReport("SPAM", `${max}a`)).toBe(false);
    });
});

// Risque : l'encart « pseudo remplacé » affiché à un lecteur qui a choisi un
// pseudo de cette forme, ou absent après une réinitialisation.
describe("isResetUserName", () => {
    const id = "7f3a9c1e-0000-4000-8000-000000000000";

    it("reconnaît le pseudo posé par la modération", () => {
        expect(isResetUserName({ id, userName: "Lecteur-7f3a" })).toBe(true);
    });

    it("ignore un pseudo de même forme qui ne vient pas de son id", () => {
        expect(isResetUserName({ id, userName: "Lecteur-0000" })).toBe(false);
    });
});
