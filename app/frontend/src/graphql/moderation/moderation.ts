import { gql } from "@apollo/client";

export const REPORT_CONTENT = gql`
    mutation ReportContent($input: ReportContentInput!) {
        reportContent(input: $input)
    }
`;

export const MODERATION_SUMMARY = gql`
    query ModerationSummary {
        moderationSummary {
            open
            hidden
            closed
            openByType {
                targetType
                count
            }
            oldestOpenAt
        }
    }
`;

export const MODERATION_QUEUE = gql`
    query ModerationQueue(
        $section: ModerationSection!
        $page: Int
        $limit: Int
    ) {
        moderationQueue(section: $section, page: $page, limit: $limit) {
            totalCount
            items {
                id
                targetType
                targetId
                status
                isDeleted
                content
                hasSpoiler
                owner {
                    id
                    userName
                    avatar
                    role
                }
                book {
                    id
                    title
                }
                author {
                    id
                    firstname
                    lastname
                }
                bookList {
                    id
                    name
                }
                userBookId
                reportCount
                reasons {
                    reason
                    count
                }
                firstReportedAt
                lastReportedAt
                resolvedAt
                details
                reporters {
                    user {
                        id
                        userName
                    }
                    reportedAt
                }
                moderatedAt
                moderationReason
                canModerate
            }
        }
    }
`;

export const MODERATE_CONTENT = gql`
    mutation ModerateContent($input: ModerationDecisionInput!) {
        moderateContent(input: $input)
    }
`;

export const UNHIDE_CONTENT = gql`
    mutation UnhideContent($input: ModerationTargetInput!) {
        unhideContent(input: $input)
    }
`;
