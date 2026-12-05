import { XPResultType } from "../../types/types";

/**
 * Dernier niveau, celui du dixième titre (`seed-titles.ts`). Au-delà, l'XP
 * continue de s'accumuler dans `User.xp` et compte pour le classement
 * (`totalXp`), sans nouveau niveau.
 */
export const MAX_LEVEL = 10;

export function getXpNeededForLevel(level: number): number {
    return 100 * level;
}

export function addUserXP(
    currentXP: number,
    currentLevel: number,
    gainedXP: number,
): XPResultType {
    let newXP = currentXP + gainedXP;
    let newLevel = currentLevel;
    let levelUp = false;

    while (newLevel < MAX_LEVEL && newXP >= getXpNeededForLevel(newLevel)) {
        newXP -= getXpNeededForLevel(newLevel);
        newLevel++;
        levelUp = true;
    }

    return {
        newXP,
        newLevel,
        levelUp,
    };
}
