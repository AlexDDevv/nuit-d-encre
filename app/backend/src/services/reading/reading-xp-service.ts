import { Like } from "typeorm";
import { User } from "../../database/entities/user/user";
import { UserActions } from "../../database/entities/user/user-actions";
import { ReadingReward } from "../../database/entities/user/reading-reward";
import { UserActionType } from "../../types/types";
import { ActionXPMap } from "../../utils/actionsXpMap";
import { xpKeys } from "../../utils/xp-keys";
import { grantXpService } from "../grind/grant-xp-service";
import {
    isRewardableDay,
    STREAK_LENGTH,
    streakLengthUntil,
    streakMilestoneDays,
} from "./reading-streak";

const DAY_KEY_PREFIX = xpKeys.readingDay("");

/**
 * XP de régularité : 5 XP par jour de lecture (une fois par jour), puis bonus
 * de série à chaque septième jour consécutif. Renvoie l'XP accordée et la
 * longueur de la série, pour le retour affiché au lecteur.
 */
export async function grantReadingProgressXp(
    user: User,
    readOn: string,
    progressed: boolean,
): Promise<ReadingReward> {
    const reward: ReadingReward = { xp: 0, streakDays: 0 };
    if (!progressed || !isRewardableDay(readOn)) return reward;

    const dayGranted = await grantXpService(
        user,
        UserActionType.READING_DAY,
        {
            xpKey: xpKeys.readingDay(readOn),
            metadata: { day: readOn },
        },
    );
    if (!dayGranted) return reward;
    reward.xp += ActionXPMap[UserActionType.READING_DAY];

    const rewarded = await UserActions.find({
        where: {
            user: { id: user.id },
            type: UserActionType.READING_DAY,
            xpKey: Like(`${DAY_KEY_PREFIX}%`),
        },
        select: { xpKey: true },
    });
    const days = rewarded.map((a) =>
        (a.xpKey ?? "").slice(DAY_KEY_PREFIX.length),
    );
    reward.streakDays = streakLengthUntil(days, readOn);

    const milestones = streakMilestoneDays(days, readOn);
    for (const [i, milestone] of milestones.entries()) {
        const granted = await grantXpService(
            user,
            UserActionType.READING_STREAK,
            {
                xpKey: xpKeys.readingStreak(milestone),
                metadata: { days: (i + 1) * STREAK_LENGTH },
            },
        );
        if (granted) reward.xp += ActionXPMap[UserActionType.READING_STREAK];
    }
    return reward;
}
