import { gql } from "@apollo/client";

export const GET_NOTIFICATIONS = gql`
    query Notifications($limit: Int, $offset: Int, $newSince: DateTimeISO) {
        notificationsSeenAt
        notifications(limit: $limit, offset: $offset, newSince: $newSince) {
            id
            type
            occurredAt
            isNew
            actor {
                id
                userName
                avatar
            }
            actorCount
            book {
                id
                title
            }
            reviewId
            quoteId
            commentExcerpt
            quoteExcerpt
            quoteHasSpoiler
            targetType
            reportOutcome
            moderationReason
            bookListId
            bookListName
        }
    }
`;

export const GET_UNREAD_NOTIFICATION_COUNT = gql`
    query UnreadNotificationCount {
        unreadNotificationCount
    }
`;

export const MARK_NOTIFICATIONS_SEEN = gql`
    mutation MarkNotificationsSeen($seenAt: DateTimeISO!) {
        markNotificationsSeen(seenAt: $seenAt)
    }
`;
