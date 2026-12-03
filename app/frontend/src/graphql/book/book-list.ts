import { gql } from "@apollo/client";

const BOOK_LIST_FIELDS = `
    id
    name
    description
    isPrivate
    itemCount
    previewBooks {
        id
        title
        coverUrl
        author {
            id
            firstname
            lastname
        }
    }
    isMine
    createdAt
    updatedAt
    owner {
        id
        userName
        avatar
    }
`;

export const GET_BOOK_LIST = gql`
    query BookList($id: ID!) {
        bookList(id: $id) {
            ${BOOK_LIST_FIELDS}
        }
    }
`;

/** Livres d'une liste ; `myUserBook` = statut du lecteur qui regarde. */
export const GET_BOOK_LIST_ITEMS = gql`
    query BookListItems($listId: ID!, $page: Int, $limit: Int) {
        bookListItems(listId: $listId, page: $page, limit: $limit) {
            items {
                id
                position
                note
                book {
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
                    author {
                        id
                        firstname
                        lastname
                    }
                    myUserBook {
                        id
                        status
                    }
                }
            }
            total
        }
    }
`;

/** Mes listes ; `containsBook` coche celles qui contiennent déjà le livre. */
export const GET_MY_BOOK_LISTS = gql`
    query MyBookLists($bookId: ID!, $withBook: Boolean!) {
        myBookLists {
            ${BOOK_LIST_FIELDS}
            containsBook(bookId: $bookId) @include(if: $withBook)
        }
    }
`;

export const GET_USER_BOOK_LISTS = gql`
    query UserBookLists($userId: ID!, $page: Int, $limit: Int) {
        userBookLists(userId: $userId, page: $page, limit: $limit) {
            items {
                ${BOOK_LIST_FIELDS}
            }
            total
        }
    }
`;

export const GET_BOOK_LISTS_FOR_BOOK = gql`
    query BookListsForBook($bookId: ID!) {
        bookListsForBook(bookId: $bookId) {
            ${BOOK_LIST_FIELDS}
        }
    }
`;

export const CREATE_BOOK_LIST = gql`
    mutation CreateBookList($input: CreateBookListInput!) {
        createBookList(input: $input) {
            ${BOOK_LIST_FIELDS}
        }
    }
`;

export const UPDATE_BOOK_LIST = gql`
    mutation UpdateBookList($id: ID!, $input: UpdateBookListInput!) {
        updateBookList(id: $id, input: $input) {
            ${BOOK_LIST_FIELDS}
            xpGained
        }
    }
`;

export const DELETE_BOOK_LIST = gql`
    mutation DeleteBookList($id: ID!) {
        deleteBookList(id: $id)
    }
`;

export const SET_BOOK_IN_LISTS = gql`
    mutation SetBookInLists($bookId: ID!, $listIds: [ID!]!) {
        setBookInLists(bookId: $bookId, listIds: $listIds) {
            lists {
                ${BOOK_LIST_FIELDS}
                containsBook(bookId: $bookId)
            }
            xpGained
        }
    }
`;

export const UPDATE_BOOK_LIST_ITEM = gql`
    mutation UpdateBookListItem(
        $itemId: ID!
        $input: UpdateBookListItemInput!
    ) {
        updateBookListItem(itemId: $itemId, input: $input) {
            id
            note
        }
    }
`;

export const REMOVE_BOOK_LIST_ITEM = gql`
    mutation RemoveBookListItem($itemId: ID!) {
        removeBookListItem(itemId: $itemId)
    }
`;

export const REORDER_BOOK_LIST = gql`
    mutation ReorderBookList($listId: ID!, $itemIds: [ID!]!) {
        reorderBookList(listId: $listId, itemIds: $itemIds)
    }
`;
