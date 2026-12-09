import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import {
    GET_NOTIFICATIONS,
    GET_UNREAD_NOTIFICATION_COUNT,
    MARK_NOTIFICATIONS_SEEN,
} from "@/graphql/notification/notification";
import { latestOccurredAt } from "@/lib/notification";
import { ReaderNotification } from "@/types/types";

/**
 * Notifications du lecteur, chargées à chaque ouverture (panneau ou page).
 * Une fois la première page reçue, tout ce qui est affiché est marqué comme
 * vu : la pastille tombe à zéro, les points « nouveau » restent affichés
 * jusqu'à la prochaine ouverture.
 */
export function useNotifications(limit: number) {
    const { data, loading, error, refetch, fetchMore } = useQuery(
        GET_NOTIFICATIONS,
        {
            variables: { limit, offset: 0 },
            fetchPolicy: "network-only",
            nextFetchPolicy: "cache-first",
            notifyOnNetworkStatusChange: true,
        },
    );
    const items: ReaderNotification[] = data?.notifications ?? [];

    const [markSeen] = useMutation(MARK_NOTIFICATIONS_SEEN, {
        update(cache) {
            cache.writeQuery({
                query: GET_UNREAD_NOTIFICATION_COUNT,
                data: { unreadNotificationCount: 0 },
            });
        },
    });
    const marked = useRef(false);
    useEffect(() => {
        if (marked.current || !data) return;
        marked.current = true;
        const seenAt = latestOccurredAt(data.notifications);
        if (seenAt) void markSeen({ variables: { seenAt } });
    }, [data, markSeen]);

    // Une page incomplète après « Voir plus » clôt la liste.
    const [exhausted, setExhausted] = useState(false);
    const loadMore = async () => {
        const { data: next } = await fetchMore({
            variables: { limit, offset: items.length },
        });
        if ((next?.notifications?.length ?? 0) < limit) setExhausted(true);
    };

    return {
        items,
        loading,
        error,
        refetch,
        loadMore,
        hasMore: !exhausted && items.length >= limit,
    };
}
