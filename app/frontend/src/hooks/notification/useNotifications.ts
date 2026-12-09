import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import {
    GET_NOTIFICATIONS,
    GET_UNREAD_NOTIFICATION_COUNT,
    MARK_NOTIFICATIONS_SEEN,
} from "@/graphql/notification/notification";
import { latestOccurredAt } from "@/lib/notification";
import { ReaderNotification } from "@/types/types";

const EPOCH = new Date(0).toISOString();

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
    // Borne de « nouveau » lue avec la première page, avant le marquage :
    // les pages suivantes et un rechargement la reprennent, sinon ce qui n'a
    // pas encore été affiché perdrait son point. Jamais ouvert : tout est nouveau.
    const newSince = useRef<string | null>(null);
    const marked = useRef(false);
    useEffect(() => {
        if (marked.current || !data) return;
        marked.current = true;
        newSince.current = data.notificationsSeenAt ?? EPOCH;
        const seenAt = latestOccurredAt(data.notifications);
        if (seenAt) void markSeen({ variables: { seenAt } });
    }, [data, markSeen]);

    // Une page incomplète après « Voir plus » clôt la liste.
    const [exhausted, setExhausted] = useState(false);
    const loadMore = async () => {
        const { data: next } = await fetchMore({
            variables: {
                limit,
                offset: items.length,
                newSince: newSince.current,
            },
        });
        if ((next?.notifications?.length ?? 0) < limit) setExhausted(true);
    };

    return {
        items,
        loading,
        error,
        refetch: () =>
            refetch({ limit, offset: 0, newSince: newSince.current }),
        loadMore,
        hasMore: !exhausted && items.length >= limit,
    };
}
