import { useState } from "react";
import { useQuery } from "@apollo/client";
import { BOOK_LIST_MAX_ITEMS, BOOK_LIST_PAGE_SIZE } from "@/lib/bookList";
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
    const { data, loading, error, refetch } = useQuery<{ bookList: BookList }>(
        GET_BOOK_LIST,
        { variables: { id }, skip: !id },
    );
    return { list: data?.bookList ?? null, loading, error, refetch };
}

/**
 * Livres d'une liste, dans l'ordre. `whole` : la liste entière (propriétaire,
 * qui réordonne l'ensemble) ; sinon « Voir plus » agrandit la page de 24.
 */
export function useBookListItems(listId: string | undefined, whole: boolean) {
    const [limit, setLimit] = useState(BOOK_LIST_PAGE_SIZE);
    const { data, loading, error, refetch } = useQuery<{
        bookListItems: BookListItemsResult;
    }>(GET_BOOK_LIST_ITEMS, {
        variables: {
            listId,
            page: 1,
            limit: whole ? BOOK_LIST_MAX_ITEMS : limit,
        },
        skip: !listId,
    });
    const items = data?.bookListItems.items ?? [];
    const total = data?.bookListItems.total ?? 0;
    return {
        items,
        total,
        loading,
        error,
        refetch,
        hasMore: items.length < total,
        loadMore: () =>
            setLimit((l) =>
                Math.min(l + BOOK_LIST_PAGE_SIZE, BOOK_LIST_MAX_ITEMS),
            ),
    };
}

/** Mes listes ; avec `bookId`, chacune dit si elle contient ce livre. */
export function useMyBookLists(bookId?: string, skip = false) {
    const { data, loading, error, refetch } = useQuery<{
        myBookLists: BookList[];
    }>(GET_MY_BOOK_LISTS, {
        variables: { bookId: bookId ?? "", withBook: !!bookId },
        skip,
    });
    return { lists: data?.myBookLists ?? [], loading, error, refetch };
}

/** Listes d'un lecteur : publiques, ou toutes pour lui-même. « Voir plus »
 * agrandit la page plutôt que d'en demander une suivante. */
export function useUserBookLists(userId: string | undefined, pageSize: number) {
    const [limit, setLimit] = useState(pageSize);
    const { data, loading } = useQuery<{ userBookLists: BookListsResult }>(
        GET_USER_BOOK_LISTS,
        { variables: { userId, limit }, skip: !userId },
    );
    const lists = data?.userBookLists.items ?? [];
    const total = data?.userBookLists.total ?? 0;
    return {
        lists,
        total,
        loading,
        hasMore: lists.length < total,
        loadMore: () => setLimit((l) => l + pageSize),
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
