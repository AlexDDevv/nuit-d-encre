import { useEffect } from "react";
import { useQuery } from "@apollo/client";
import { GET_UNREAD_NOTIFICATION_COUNT } from "@/graphql/notification/notification";
import { useAuthContext } from "@/hooks/auth/useAuthContext";

const POLL_MS = 60_000;

/**
 * Pastille de la cloche : rafraîchie chaque minute tant que l'onglet est
 * visible, aussitôt au retour sur l'onglet, jamais sans session.
 */
export function useUnreadNotificationCount(): { count: number } {
    const { user } = useAuthContext();
    const { data, refetch } = useQuery(GET_UNREAD_NOTIFICATION_COUNT, {
        skip: !user,
        fetchPolicy: "network-only",
        nextFetchPolicy: "cache-first",
        pollInterval: POLL_MS,
        skipPollAttempt: () => document.hidden,
    });

    useEffect(() => {
        if (!user) return;
        const onVisible = () => {
            if (!document.hidden) void refetch();
        };
        document.addEventListener("visibilitychange", onVisible);
        return () =>
            document.removeEventListener("visibilitychange", onVisible);
    }, [user, refetch]);

    return { count: user ? (data?.unreadNotificationCount ?? 0) : 0 };
}
