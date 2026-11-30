import { In } from "typeorm";
import { Arg, Authorized, Ctx, Int, Query, Resolver } from "type-graphql";
import { UserActions } from "../../../database/entities/user/user-actions";
import { UserFollow } from "../../../database/entities/user/user-follow";
import { ReadingSession } from "../../../database/entities/user/reading-session";
import { Context, UserActionType } from "../../../types/types";
import { FeedEntry } from "./feed-entry";
import { onlyVisibleActions } from "../../../utils/visibility";
import { requireUser } from "../../../utils/current-user";

/** Projette une action (avec sa relation `user`) vers un FeedEntry. */
export function toFeedEntry(action: UserActions): FeedEntry {
    return {
        id: action.id,
        type: action.type,
        metadata: action.metadata ?? null,
        targetId: action.targetId ?? null,
        createdAt: action.createdAt,
        actor: {
            id: action.user.id,
            userName: action.user.userName,
            avatar: action.user.avatar ?? null,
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
    /** Activité des comptes suivis, actions de bibliothèque privée exclues. */
    @Authorized()
    @Query(() => [FeedEntry])
    async activityFeed(
        @Arg("limit", () => Int, { defaultValue: 20 }) limit: number,
        @Arg("offset", () => Int, { defaultValue: 0 }) offset: number,
        @Ctx() context: Context,
    ): Promise<FeedEntry[]> {
        const me = await requireUser(context);

        const qb = UserActions.createQueryBuilder("action")
            .innerJoinAndSelect("action.user", "user")
            .innerJoin(
                UserFollow,
                "follow",
                '"follow"."followingId" = "user"."id" AND "follow"."followerId" = :meId',
                { meId: me.id },
            )
            .orderBy("action.createdAt", "DESC")
            .take(Math.min(Math.max(limit, 1), 50))
            .skip(Math.max(offset, 0));

        const actions = await onlyVisibleActions(
            qb,
            me,
            "action",
            "user",
        ).getMany();
        return attachSharedNotes(actions.map(toFeedEntry));
    }

    /** Activité de tous les lecteurs (découverte), mêmes règles de visibilité. */
    @Authorized()
    @Query(() => [FeedEntry])
    async globalActivityFeed(
        @Arg("limit", () => Int, { defaultValue: 20 }) limit: number,
        @Ctx() context: Context,
    ): Promise<FeedEntry[]> {
        const me = await requireUser(context);

        const qb = UserActions.createQueryBuilder("action")
            .innerJoinAndSelect("action.user", "user")
            .orderBy("action.createdAt", "DESC")
            .take(Math.min(Math.max(limit, 1), 50));

        const actions = await onlyVisibleActions(
            qb,
            me,
            "action",
            "user",
        ).getMany();
        return attachSharedNotes(actions.map(toFeedEntry));
    }
}
