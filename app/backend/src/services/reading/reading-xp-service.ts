import { Like } from "typeorm";
import { User } from "../../database/entities/user/user";
import { UserActions } from "../../database/entities/user/user-actions";
import { UserActionType } from "../../types/types";
import { xpKeys } from "../../utils/xp-keys";
import { grantXpService } from "../grind/grant-xp-service";
import {
    isRewardableDay,
    STREAK_LENGTH,
    streakMilestoneDays,
} from "./reading-streak";

const DAY_KEY_PREFIX = xpKeys.readingDay("");

/**
 * XP de régularité : 5 XP par jour de lecture (une fois par jour), puis bonus
 * de série à chaque septième jour consécutif.
 */
export async function grantReadingProgressXp(
    user: User,
    readOn: string,
    progressed: boolean,
): Promise<{ day: boolean; streak: boolean }> {
    const result = { day: false, streak: false };
    if (!progressed || !isRewardableDay(readOn)) return result;

    result.day = await grantXpService(user, UserActionType.READING_DAY, {
        xpKey: xpKeys.readingDay(readOn),
        metadata: { day: readOn },
    });
    if (!result.day) return result;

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
        result.streak = result.streak || granted;
    }
    return result;
}
