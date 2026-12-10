import { gql } from "@apollo/client";

/** Champs d'une `BookCard` hors page auteur (auteur inclus). */
const BOOK_CARD_FIELDS = gql`
    fragment RecommendedBookCard on Book {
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
        author {
            id
            firstname
            lastname
        }
        averageRating
        reviewCount
        isInLibrary
    }
`;

export const GET_SIMILAR_BOOKS = gql`
    ${BOOK_CARD_FIELDS}
    query SimilarBooks($bookId: ID!) {
        similarBooks(bookId: $bookId) {
            ...RecommendedBookCard
        }
    }
`;

export const GET_SIMILAR_AUTHORS = gql`
    query SimilarAuthors($authorId: ID!) {
        similarAuthors(authorId: $authorId) {
            id
            firstname
            lastname
            isIncomplete
            nationality
            bookCount
            birthDate
            biography
            wikipediaUrl
            officialWebsite
        }
    }
`;

export const GET_LIKED_BY_FOLLOWING = gql`
    ${BOOK_CARD_FIELDS}
    query LikedByFollowing {
        likedByFollowing {
            likerCount
            likers {
                id
                userName
            }
            book {
                ...RecommendedBookCard
            }
        }
    }
`;
