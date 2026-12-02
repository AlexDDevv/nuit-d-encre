import { useQuery } from "@apollo/client";
import {
    GET_BOOK_LIST,
    GET_BOOK_LIST_ITEMS,
    GET_BOOK_LISTS_FOR_BOOK,
    GET_MY_BOOK_LISTS,
    GET_USER_BOOK_LISTS,
} from "@/graphql/book/book-list";
import { BookList, BookListItemsResult, BookListsResult } from "@/types/types";

/** Une liste : NOT_FOUND si elle est privée et pas à moi. */
export function useBookList(id: string | undefined) {
    const { data, loading, error } = useQuery<{ bookList: BookList }>(
        GET_BOOK_LIST,
        { variables: { id }, skip: !id },
    );
    return { list: data?.bookList ?? null, loading, error };
}

/** Livres d'une liste, page par page (24 par défaut). */
export function useBookListItems(
    listId: string | undefined,
    page = 1,
    limit = 24,
) {
    const { data, loading, error } = useQuery<{
        bookListItems: BookListItemsResult;
    }>(GET_BOOK_LIST_ITEMS, {
        variables: { listId, page, limit },
        skip: !listId,
    });
    return {
        items: data?.bookListItems.items ?? [],
        total: data?.bookListItems.total ?? 0,
        loading,
        error,
    };
}

/** Mes listes ; avec `bookId`, chacune dit si elle contient ce livre. */
export function useMyBookLists(bookId?: string, skip = false) {
    const { data, loading } = useQuery<{ myBookLists: BookList[] }>(
        GET_MY_BOOK_LISTS,
        {
            variables: { bookId: bookId ?? "", withBook: !!bookId },
            skip,
        },
    );
    return { lists: data?.myBookLists ?? [], loading };
}

/** Listes d'un lecteur : publiques, ou toutes pour lui-même. */
export function useUserBookLists(userId: string | undefined, limit = 12) {
    const { data, loading } = useQuery<{ userBookLists: BookListsResult }>(
        GET_USER_BOOK_LISTS,
        { variables: { userId, limit }, skip: !userId },
    );
    return {
        lists: data?.userBookLists.items ?? [],
        total: data?.userBookLists.total ?? 0,
        loading,
    };
}

/** Listes publiques (2 livres ou plus) qui contiennent ce livre. */
export function useBookListsForBook(bookId: string | undefined) {
    const { data, loading } = useQuery<{ bookListsForBook: BookList[] }>(
        GET_BOOK_LISTS_FOR_BOOK,
        { variables: { bookId }, skip: !bookId },
    );
    return { lists: data?.bookListsForBook ?? [], loading };
}
