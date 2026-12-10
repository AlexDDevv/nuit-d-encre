import { gql } from "@apollo/client";

/** Champs d'une `AuthorCard` (catalogue, auteurs proches). */
export const AUTHOR_CARD_FIELDS = gql`
    fragment AuthorCardFields on Author {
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
`;

export const GET_AUTHORS = gql`
    ${AUTHOR_CARD_FIELDS}
    query Authors($filters: AuthorsQueryInput) {
        authors(filters: $filters) {
            allAuthors {
                ...AuthorCardFields
            }
            totalCount
            page
            limit
        }
    }
`;

export const GET_AUTHOR = gql`
    query Author($authorId: ID!) {
        author(id: $authorId) {
            id
            firstname
            lastname
            birthDate
            biography
            nationality
            wikipediaUrl
            officialWebsite
            createdAt
            isIncomplete
            missingFields
            books {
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
            }
            user {
                id
            }
        }
        xpRewards {
            type
            xp
        }
    }
`;

export const CREATE_AUTHOR = gql`
    mutation CreateAuthor($data: CreateAuthorInput!) {
        createAuthor(data: $data) {
            id
            firstname
            lastname
            birthDate
            biography
            nationality
            wikipediaUrl
            officialWebsite
            # Complétude à jour dans le cache avant le retour sur la fiche.
            isIncomplete
            missingFields
            user {
                id
            }
        }
    }
`;

export const UPDATE_AUTHOR = gql`
    mutation UpdateAuthor($data: UpdateAuthorInput!) {
        # Renvoie la complétude avec les champs modifiés : le cache est à jour
        # avant le retour sur la fiche (sans bandeau périmé).
        updateAuthor(data: $data) {
            id
            firstname
            lastname
            birthDate
            biography
            nationality
            wikipediaUrl
            officialWebsite
            isIncomplete
            missingFields
            user {
                id
            }
        }
    }
`;

export const DELETE_AUTHOR = gql`
    mutation DeleteAuthor($authorId: ID!) {
        deleteAuthor(id: $authorId) {
            id
        }
    }
`;
