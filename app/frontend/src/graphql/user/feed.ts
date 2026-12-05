import { gql } from "@apollo/client";

const FEED_FIELDS = `
    id
    type
    category
    metadata
    targetId
    note
    createdAt
    actor {
        id
        userName
        avatar
        level
    }
`;

export const GET_ACTIVITY_FEED = gql`
    query ActivityFeed($limit: Int, $offset: Int, $category: ActivityCategory) {
        activityFeed(limit: $limit, offset: $offset, category: $category) {
            ${FEED_FIELDS}
        }
    }
`;

export const GET_GLOBAL_ACTIVITY_FEED = gql`
    query GlobalActivityFeed($limit: Int, $offset: Int, $category: ActivityCategory) {
        globalActivityFeed(
            limit: $limit
            offset: $offset
            category: $category
        ) {
            ${FEED_FIELDS}
        }
    }
`;
