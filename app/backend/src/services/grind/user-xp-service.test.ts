import { addUserXP } from "./user-xp-service";

// Risque : un passage de niveau perd ou duplique le surplus d'XP.
describe("addUserXP", () => {
    it("adds XP without leveling up below the threshold", () => {
        expect(addUserXP(20, 1, 50)).toEqual({
            newXP: 70,
            newLevel: 1,
            levelUp: false,
        });
    });

    it("levels up and carries the XP surplus over", () => {
        // 80 + 50 = 130 → level 2, 30 XP remaining
        expect(addUserXP(80, 1, 50)).toEqual({
            newXP: 30,
            newLevel: 2,
            levelUp: true,
        });
    });

    it("levels up several times in a row when the gain is large enough", () => {
        // 0 + 350 → level 1→2 (-100), level 2→3 (-200), 50 XP remaining
        expect(addUserXP(0, 1, 350)).toEqual({
            newXP: 50,
            newLevel: 3,
            levelUp: true,
        });
    });

    it("levels up when landing exactly on the threshold", () => {
        expect(addUserXP(50, 1, 50)).toEqual({
            newXP: 0,
            newLevel: 2,
            levelUp: true,
        });
    });
});

// Risque : un lecteur dépasse le dernier titre (niveau 10) et la frise du
// profil n'a plus de palier à montrer ; son XP doit continuer à compter pour
// le classement.
describe("addUserXP au niveau maximal", () => {
    it("s'arrête au niveau 10 et garde toute l'XP gagnée", () => {
        expect(addUserXP(800, 9, 5000)).toEqual({
            newXP: 4900,
            newLevel: 10,
            levelUp: true,
        });
        expect(addUserXP(4900, 10, 2000)).toEqual({
            newXP: 6900,
            newLevel: 10,
            levelUp: false,
        });
    });
});
