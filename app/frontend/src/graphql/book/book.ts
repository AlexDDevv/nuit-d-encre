import { gql } from "@apollo/client";

export const GET_BOOKS = gql`
    query Books($filters: BooksQueryInput) {
        books(filters: $filters) {
            allBooks {
                id
                title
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
        xpRewards {
            type
            xp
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
        # Renvoie ce que le formulaire modifie, complétude comprise : le cache
        # est à jour avant le retour sur la fiche (sans bandeau périmé).
        updateBook(data: $data) {
            id
            title
            summary
            isbn13
            pageCount
            publishedYear
            language
            publisher
            format
            category {
                id
                name
            }
            author {
                id
                firstname
                lastname
            }
            isIncomplete
            missingFields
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
