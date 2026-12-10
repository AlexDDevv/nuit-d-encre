import { gql } from "@apollo/client";

const QUOTE_FIELDS = `
    id
    text
    page
    isPrivate
    hasSpoiler
    moderationReason
    likeCount
    likedByMe
    isMine
    createdAt
    updatedAt
    author {
        id
        userName
        avatar
    }
    book {
        id
        title
        pageCount
    }
`;

export const GET_BOOK_QUOTES = gql`
    query BookQuotes($bookId: ID!, $sort: QuoteSort, $limit: Int) {
        bookQuotes(bookId: $bookId, sort: $sort, limit: $limit) {
            items {
                ${QUOTE_FIELDS}
            }
            total
        }
    }
`;

export const GET_USER_QUOTES = gql`
    query UserQuotes($userId: ID!, $limit: Int) {
        userQuotes(userId: $userId, limit: $limit) {
            items {
                ${QUOTE_FIELDS}
            }
            total
        }
    }
`;

export const GET_MY_BOOK_QUOTES = gql`
    query MyBookQuotes($bookId: ID!) {
        myBookQuotes(bookId: $bookId) {
            ${QUOTE_FIELDS}
        }
    }
`;

export const ADD_QUOTE = gql`
    mutation AddQuote($input: CreateQuoteInput!) {
        addQuote(input: $input) {
            ${QUOTE_FIELDS}
            xpGained
        }
    }
`;

export const UPDATE_QUOTE = gql`
    mutation UpdateQuote($id: ID!, $input: UpdateQuoteInput!) {
        updateQuote(id: $id, input: $input) {
            ${QUOTE_FIELDS}
        }
    }
`;

export const DELETE_QUOTE = gql`
    mutation DeleteQuote($id: ID!) {
        deleteQuote(id: $id)
    }
`;

export const TOGGLE_QUOTE_LIKE = gql`
    mutation ToggleQuoteLike($quoteId: ID!) {
        toggleQuoteLike(quoteId: $quoteId) {
            likeCount
            likedByMe
        }
    }
`;
