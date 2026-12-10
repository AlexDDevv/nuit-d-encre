import { gql } from "@apollo/client";

const SESSION_FIELDS = `
    id
    readingNumber
    page
    readOn
    note
    isShared
    moderationReason
    createdAt
    updatedAt
`;

export const GET_READING_SESSIONS = gql`
    query ReadingSessions($filters: ReadingSessionsInput!) {
        readingSessions(filters: $filters) {
            ${SESSION_FIELDS}
        }
    }
`;

export const ADD_READING_SESSION = gql`
    mutation AddReadingSession($data: AddReadingSessionInput!) {
        addReadingSession(data: $data) {
            ${SESSION_FIELDS}
            reward {
                xp
                streakDays
            }
        }
    }
`;

export const UPDATE_READING_SESSION = gql`
    mutation UpdateReadingSession($data: UpdateReadingSessionInput!) {
        updateReadingSession(data: $data) {
            ${SESSION_FIELDS}
            reward {
                xp
                streakDays
            }
        }
    }
`;

export const DELETE_READING_SESSION = gql`
    mutation DeleteReadingSession($id: ID!) {
        deleteReadingSession(id: $id)
    }
`;
