import { gql } from "@apollo/client";

const YEAR_BOOK = gql`
    fragment YearBookFields on Book {
        id
        title
        coverUrl
        pageCount
        author {
            id
            firstname
            lastname
        }
    }
`;

export const GET_YEAR_IN_REVIEW = gql`
    ${YEAR_BOOK}
    query YearInReview($userId: ID!, $year: Int!) {
        yearInReview(userId: $userId, year: $year) {
            year
            booksRead
            pagesRead
            booksByMonth
            firstBook {
                ...YearBookFields
            }
            lastBook {
                ...YearBookFields
            }
            longestBook {
                ...YearBookFields
            }
            topCategories {
                name
                count
            }
            topAuthors {
                count
                author {
                    id
                    firstname
                    lastname
                }
            }
            readingDays
            longestStreak
            goal {
                target
                booksRead
            }
            reviewsWritten
            favoriteReview {
                id
                rating
                book {
                    ...YearBookFields
                }
            }
            quotesSaved
            topQuote {
                id
                text
                hasSpoiler
                likeCount
                page
                book {
                    ...YearBookFields
                }
            }
            listsCreated
        }
    }
`;
