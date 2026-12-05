import { useEffect, useState } from "react";
import { useQuery } from "@apollo/client";
import {
    GET_ACTIVITY_FEED,
    GET_GLOBAL_ACTIVITY_FEED,
} from "@/graphql/user/feed";
import { ActivityFilter, FeedEntry, FeedTab } from "@/types/types";

const PAGE = 10;

/**
 * Fil d'activité : actions des lecteurs suivis, ou flux global de la
 * communauté (onglet « Communauté », ou repli d'office sans abonnement). Le
 * filtre par famille d'action est appliqué par le serveur, « Voir plus »
 * charge la page suivante.
 */
export function useActivityFeed(tab: FeedTab, filter: ActivityFilter) {
    const category = filter === "all" ? null : filter;

    // Sans filtre : sert aussi à savoir si l'on suit quelqu'un d'actif.
    const followingAll = useQuery(GET_ACTIVITY_FEED, {
        variables: { limit: PAGE, offset: 0, category: null },
    });
    const isEmpty =
        !followingAll.loading &&
        followingAll.data !== undefined &&
        followingAll.data.activityFeed.length === 0;
    const discovery = isEmpty || tab === "communaute";

    const feed = useQuery(
        discovery ? GET_GLOBAL_ACTIVITY_FEED : GET_ACTIVITY_FEED,
        {
            variables: { limit: PAGE, offset: 0, category },
            skip: !discovery && category === null,
        },
    );
    const current = !discovery && category === null ? followingAll : feed;
    const entries: FeedEntry[] =
        (discovery
            ? current.data?.globalActivityFeed
            : current.data?.activityFeed) ?? [];

    // Une page incomplète, ou vide après « Voir plus », clôt le fil.
    const [exhausted, setExhausted] = useState(false);
    useEffect(() => setExhausted(false), [discovery, category]);

    const loadMore = async () => {
        const { data } = await current.fetchMore({
            variables: { offset: entries.length, category },
        });
        const page: FeedEntry[] =
            (discovery ? data?.globalActivityFeed : data?.activityFeed) ?? [];
        if (page.length < PAGE) setExhausted(true);
    };

    return {
        entries,
        discovery,
        isEmpty,
        loading: current.loading,
        hasMore: !exhausted && entries.length >= PAGE,
        loadMore,
    };
}
