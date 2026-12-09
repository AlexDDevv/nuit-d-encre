import { useEffect } from "react";
import { useQuery } from "@apollo/client";
import { GET_UNREAD_NOTIFICATION_COUNT } from "@/graphql/notification/notification";
import { useAuthContext } from "@/hooks/auth/useAuthContext";

const POLL_MS = 30_000;

/**
 * Pastille de la cloche : rafraîchie toutes les 30 s tant que l'onglet est
 * visible, et aussitôt au retour sur l'onglet ou sur la fenêtre (deux
 * fenêtres côte à côte ne déclenchent pas `visibilitychange`), jamais sans
 * session.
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
        window.addEventListener("focus", onVisible);
        return () => {
            document.removeEventListener("visibilitychange", onVisible);
            window.removeEventListener("focus", onVisible);
        };
    }, [user, refetch]);

    return { count: user ? (data?.unreadNotificationCount ?? 0) : 0 };
}
