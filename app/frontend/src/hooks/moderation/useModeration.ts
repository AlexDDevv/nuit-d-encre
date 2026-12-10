import { useMutation, useQuery } from "@apollo/client";
import {
    MODERATE_CONTENT,
    MODERATION_QUEUE,
    MODERATION_SUMMARY,
    UNHIDE_CONTENT,
} from "@/graphql/moderation/moderation";
import {
    ModerationQueueItem,
    ModerationSection,
    ModerationSummary,
} from "@/types/types";

/** Lignes par page de la file. */
export const MODERATION_PAGE_SIZE = 20;

/** Compteurs : segments, pastille de l'onglet, bloc du tableau de bord. */
export function useModerationSummary() {
    const { data, loading, error, refetch } = useQuery<{
        moderationSummary: ModerationSummary;
    }>(MODERATION_SUMMARY, { fetchPolicy: "cache-and-network" });
    return {
        summary: data?.moderationSummary ?? null,
        loading: loading && !data,
        error,
        refetch,
    };
}

/** Une page d'une section de la file. */
export function useModerationQueue(section: ModerationSection, page: number) {
    const { data, loading, error, refetch } = useQuery<{
        moderationQueue: { items: ModerationQueueItem[]; totalCount: number };
    }>(MODERATION_QUEUE, {
        variables: { section, page, limit: MODERATION_PAGE_SIZE },
        fetchPolicy: "cache-and-network",
    });
    return {
        items: data?.moderationQueue.items ?? [],
        totalCount: data?.moderationQueue.totalCount ?? 0,
        loading: loading && !data,
        error,
        refetch,
    };
}

const REFRESH = { refetchQueries: [MODERATION_QUEUE, MODERATION_SUMMARY] };

/** Décisions de l'équipe ; la file et ses compteurs se rechargent ensuite. */
export function useModerationDecisions() {
    const [moderate, moderating] = useMutation(MODERATE_CONTENT, REFRESH);
    const [unhide, unhiding] = useMutation(UNHIDE_CONTENT, REFRESH);
    return {
        moderate: (input: Record<string, unknown>) =>
            moderate({ variables: { input } }),
        unhide: (input: { targetType: string; targetId: string }) =>
            unhide({ variables: { input } }),
        busy: moderating.loading || unhiding.loading,
    };
}
