import { Notification, NotificationDraft } from "./notification-types";

/**
 * Fusionne les sources (chacune déjà triée et limitée à `offset + limit + 1`
 * lignes), trie par date puis id décroissants (ordre total : une page ne
 * répète ni ne saute rien), découpe la page et pose `isNew` : arrivé
 * strictement après la dernière ouverture, tout s'il n'y en a jamais eu.
 */
export function mergeNotifications(
    sources: NotificationDraft[][],
    options: { offset: number; limit: number; seenAt: Date | null },
): Notification[] {
    const { offset, limit, seenAt } = options;
    return sources
        .flat()
        .sort(
            (a, b) =>
                b.occurredAt.getTime() - a.occurredAt.getTime() ||
                (a.id < b.id ? 1 : a.id > b.id ? -1 : 0),
        )
        .slice(offset, offset + limit)
        .map((draft) => ({
            ...draft,
            isNew: seenAt === null || draft.occurredAt > seenAt,
        }));
}
