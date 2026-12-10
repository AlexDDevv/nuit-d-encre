import { In, SelectQueryBuilder } from "typeorm";
import { Arg, Authorized, Ctx, Int, Query, Resolver } from "type-graphql";
import { UserActions } from "../../../database/entities/user/user-actions";
import { UserFollow } from "../../../database/entities/user/user-follow";
import { ReadingSession } from "../../../database/entities/user/reading-session";
import { Context, UserActionType } from "../../../types/types";
import { FeedEntry } from "./feed-entry";
import { onlyVisibleActions } from "../../../utils/visibility";
import { requireUser } from "../../../utils/current-user";
import { User } from "../../../database/entities/user/user";
import {
    ACTION_CATEGORY,
    ActivityCategory,
    ActivityCategoryEnum,
    actionTypesIn,
} from "../../../services/feed/activity-category";

/** Projette une action (avec sa relation `user`) vers un FeedEntry. */
export function toFeedEntry(action: UserActions): FeedEntry {
    return {
        id: action.id,
        type: action.type,
        category: ACTION_CATEGORY[action.type as UserActionType],
        metadata: action.metadata ?? null,
        targetId: action.targetId ?? null,
        createdAt: action.createdAt,
        actor: {
            id: action.user.id,
            userName: action.user.userName,
            // Profil masqué par la modération : pas d'avatar dans le fil.
            avatar: action.user.profileModeratedAt
                ? null
                : (action.user.avatar ?? null),
            level: action.user.level,
        },
    };
}

/**
 * Pose le texte des notes partagées en une requête. Une entrée dont la session
 * a disparu, n'est plus partagée ou n'a pas de texte est retirée : le fil ne
 * montre jamais une note retirée (la page peut donc compter moins de `limit`).
 */
export async function attachSharedNotes(
    entries: FeedEntry[],
): Promise<FeedEntry[]> {
    const ids = entries
        .filter(
            (entry) =>
                entry.type === UserActionType.READING_NOTE_SHARED &&
                entry.targetId,
        )
        .map((entry) => entry.targetId as string);
    if (ids.length === 0) return entries;

    const sessions = await ReadingSession.find({
        where: { id: In(ids) },
        select: { id: true, note: true, isShared: true },
    });
    const notes = new Map(
        sessions
            .filter((session) => session.isShared && session.note)
            .map((session) => [session.id, session.note as string]),
    );

    return entries.flatMap((entry) => {
        if (entry.type !== UserActionType.READING_NOTE_SHARED) return [entry];
        const note = entry.targetId ? notes.get(entry.targetId) : undefined;
        return note ? [{ ...entry, note }] : [];
    });
}

@Resolver()
export class FeedResolver {
    /**
     * Activité des comptes suivis, actions de bibliothèque privée exclues.
     * `category` restreint à une famille d'action (filtre du fil), en SQL pour
     * que la pagination reste exacte.
     */
    @Authorized()
    @Query(() => [FeedEntry])
    async activityFeed(
        @Arg("limit", () => Int, { defaultValue: 20 }) limit: number,
        @Arg("offset", () => Int, { defaultValue: 0 }) offset: number,
        @Ctx() context: Context,
        @Arg("category", () => ActivityCategoryEnum, { nullable: true })
        category?: ActivityCategory | null,
    ): Promise<FeedEntry[]> {
        const me = await requireUser(context);

        const qb = UserActions.createQueryBuilder("action")
            .innerJoinAndSelect("action.user", "user")
            .innerJoin(
                UserFollow,
                "follow",
                '"follow"."followingId" = "user"."id" AND "follow"."followerId" = :meId',
                { meId: me.id },
            );
        return readFeedPage(qb, me, { limit, offset, category });
    }

    /** Activité de tous les lecteurs (découverte), mêmes règles de visibilité. */
    @Authorized()
    @Query(() => [FeedEntry])
    async globalActivityFeed(
        @Arg("limit", () => Int, { defaultValue: 20 }) limit: number,
        @Ctx() context: Context,
        @Arg("offset", () => Int, { defaultValue: 0 }) offset = 0,
        @Arg("category", () => ActivityCategoryEnum, { nullable: true })
        category?: ActivityCategory | null,
    ): Promise<FeedEntry[]> {
        const me = await requireUser(context);

        const qb = UserActions.createQueryBuilder("action").innerJoinAndSelect(
            "action.user",
            "user",
        );
        return readFeedPage(qb, me, { limit, offset, category });
    }
}

/**
 * Page de fil : tri total (date puis id, pagination stable), famille d'action
 * facultative, règles de visibilité, notes partagées.
 */
async function readFeedPage(
    qb: SelectQueryBuilder<UserActions>,
    me: User,
    page: {
        limit: number;
        offset: number;
        category?: ActivityCategory | null;
    },
): Promise<FeedEntry[]> {
    qb.orderBy({ "action.createdAt": "DESC", "action.id": "DESC" })
        .take(Math.min(Math.max(page.limit, 1), 50))
        .skip(Math.max(page.offset, 0));
    if (page.category) {
        qb.andWhere("action.type IN (:...categoryTypes)", {
            categoryTypes: actionTypesIn(page.category),
        });
    }
    const actions = await onlyVisibleActions(
        qb,
        me,
        "action",
        "user",
    ).getMany();
    return attachSharedNotes(actions.map(toFeedEntry));
}
