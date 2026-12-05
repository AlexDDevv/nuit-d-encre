import { gql } from "@apollo/client";

export const GET_BOOKS = gql`
    query Books($filters: BooksQueryInput) {
        books(filters: $filters) {
            allBooks {
                id
                title
                isImported
                isIncomplete
                coverUrl
                publishedYear
                format
                category {
                    id
                    name
                }
                averageRating
                reviewCount
                isInLibrary
                author {
                    id
                    firstname
                    lastname
                }
            }
            totalCount
            page
            limit
        }
    }
`;

export const GET_BOOK = gql`
    query Book($bookId: ID!) {
        book(id: $bookId) {
            id
            title
            summary
            author {
                id
                firstname
                lastname
                bookCount
                books {
                    id
                    title
                    isImported
                    coverUrl
                    publishedYear
                    format
                    category {
                        id
                        name
                    }
                    averageRating
                    reviewCount
                    isInLibrary
                }
            }
            category {
                id
                name
            }
            isbn13
            coverUrl
            isImported
            isIncomplete
            missingFields
            pageCount
            publishedYear
            language
            publisher
            format
            createdAt
            user {
                id
            }
            averageRating
            recommendationCount
            reviewCount
            hasUserRecommended
            myReview {
                id
                rating
                reviewText
            }
            myUserBook {
                id
                status
                startedAt
                finishedAt
                readingNumber
                currentPage
                noteCount
            }
        }
    }
`;

export const CREATE_BOOK = gql`
    mutation CreateBook($data: CreateBookInput!) {
        createBook(data: $data) {
            id
            title
        }
    }
`;

export const UPDATE_BOOK = gql`
    mutation UpdateBook($data: UpdateBookInput!) {
        updateBook(data: $data) {
            id
            title
        }
    }
`;

export const FIND_BOOK_COVER = gql`
    mutation FindBookCover($bookId: ID!) {
        findBookCover(bookId: $bookId) {
            id
            coverUrl
        }
    }
`;

export const DELETE_BOOK = gql`
    mutation DeleteBook($bookId: ID!) {
        deleteBook(id: $bookId) {
            id
        }
    }
`;
