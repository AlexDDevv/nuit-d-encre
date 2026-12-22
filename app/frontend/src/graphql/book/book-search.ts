import { gql } from "@apollo/client";

export const SEARCH_BOOKS = gql`
    query SearchBooks($query: String!, $page: Int) {
        searchBooks(query: $query, page: $page) {
            totalCount
            hasMore
            results {
                id
                title
                author
                authorId
                category
                format
                averageRating
                reviewCount
                isInLibrary
                isIncomplete
                isbn13
                year
                publisher
                language
                coverUrl
                isInDatabase
                source
            }
        }
    }
`;

export const SEARCH_EXTERNAL_BOOKS = gql`
    query SearchExternalBooks($query: String!) {
        searchExternalBooks(query: $query) {
            title
            author
            isbn13
            year
            publisher
            language
            coverUrl
            isInDatabase
            source
        }
    }
`;

export const PREVIEW_BOOK = gql`
    query PreviewBook($isbn13: String!) {
        previewBook(isbn13: $isbn13) {
            id
            title
            author
            authorId
            authorBookCount
            isbn13
            year
            publisher
            language
            coverUrl
            pageCount
            description
            isInDatabase
            sources
        }
    }
`;

export const IMPORT_BOOK = gql`
    mutation ImportBook($isbn13: String!, $authorName: String) {
        importBook(isbn13: $isbn13, authorName: $authorName) {
            id
            title
        }
    }
`;
