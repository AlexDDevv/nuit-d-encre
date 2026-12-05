import { In } from "typeorm";
import { UserFollow } from "../../database/entities/user/user-follow";
import { User } from "../../database/entities/user/user";
import { batchCountBy } from "./book-aggregate-loaders";
import { logger } from "../../utils/logger";

type GetUser = () => Promise<User | null | undefined>;

/** Nombre d'abonnés (relations où l'id est `following`). */
export function batchFollowerCount(ids: readonly string[]): Promise<number[]> {
    return batchCountBy(UserFollow, "followingId", ids);
}

/** Nombre d'abonnements (relations où l'id est `follower`). */
export function batchFollowingCount(ids: readonly string[]): Promise<number[]> {
    return batchCountBy(UserFollow, "followerId", ids);
}

/**
 * Fabrique le batch « est-ce que l'utilisateur courant suit ces ids ? ».
 * Anonyme → tout false, zéro requête (même pattern que les flags livre).
 */
export function makeIsFollowedByMeBatch(getUser: GetUser) {
    return async (ids: readonly string[]): Promise<boolean[]> => {
        try {
            const me = await getUser();
            if (!me) return ids.map(() => false);
            const rows = await UserFollow.find({
                where: {
                    follower: { id: me.id },
                    following: { id: In([...ids]) },
                },
                relations: { following: true },
            });
            const followed = new Set(rows.map((r) => r.following.id));
            return ids.map((id) => followed.has(id));
        } catch (error) {
            logger.error({ err: error }, "DataLoader isFollowedByMe en échec");
            return ids.map(() => false);
        }
    };
}
