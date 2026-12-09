import {
    Arg,
    Authorized,
    Ctx,
    Int,
    Mutation,
    Query,
    Resolver,
} from "type-graphql";
import { Context } from "../../../types/types";
import { requireUser } from "../../../utils/current-user";
import { Notification } from "../../../services/notifications/notification-types";
import { mergeNotifications } from "../../../services/notifications/merge-notifications";
import {
    countUnreadNotifications,
    fetchNotificationDrafts,
    markNotificationsSeenUntil,
} from "../../../services/notifications/notification-sources";

const MAX_NOTIFICATIONS_PAGE = 50;

/**
 * Notifications du lecteur courant, calculées à la lecture dans les tables
 * sources. Aucun argument d'utilisateur : on ne lit jamais que les siennes.
 */
@Resolver()
export class NotificationsResolver {
    @Authorized()
    @Query(() => [Notification])
    async notifications(
        @Arg("limit", () => Int, { defaultValue: 20 }) limit: number,
        @Arg("offset", () => Int, { defaultValue: 0 }) offset: number,
        @Ctx() context: Context,
        /**
         * Borne de « nouveau » des pages suivantes : la dernière ouverture lue
         * avec la première page, avant qu'elle ne soit marquée comme vue.
         * Ne touche que l'affichage des notifications du lecteur lui-même.
         */
        @Arg("newSince", () => Date, { nullable: true })
        newSince?: Date | null,
    ): Promise<Notification[]> {
        const me = await requireUser(context);
        const page = Math.min(
            MAX_NOTIFICATIONS_PAGE,
            Math.max(1, Math.floor(limit) || 1),
        );
        const start = Math.max(0, Math.floor(offset) || 0);
        const sources = await fetchNotificationDrafts(me.id, start + page + 1);
        return mergeNotifications(sources, {
            offset: start,
            limit: page,
            seenAt: newSince ?? me.notificationsSeenAt ?? null,
        });
    }

    @Authorized()
    @Query(() => Int)
    async unreadNotificationCount(@Ctx() context: Context): Promise<number> {
        const me = await requireUser(context);
        return countUnreadNotifications(me.id, me.notificationsSeenAt ?? null);
    }

    @Authorized()
    @Query(() => Date, { nullable: true })
    async notificationsSeenAt(@Ctx() context: Context): Promise<Date | null> {
        const me = await requireUser(context);
        return me.notificationsSeenAt ?? null;
    }

    /** `seenAt` : date de la notification la plus récente affichée. */
    @Authorized()
    @Mutation(() => Date)
    async markNotificationsSeen(
        @Arg("seenAt") seenAt: Date,
        @Ctx() context: Context,
    ): Promise<Date> {
        const me = await requireUser(context);
        return markNotificationsSeenUntil(me.id, seenAt);
    }
}
