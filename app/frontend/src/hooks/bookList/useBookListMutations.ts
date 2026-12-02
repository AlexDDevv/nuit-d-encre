import { useMutation } from "@apollo/client";
import {
    CREATE_BOOK_LIST,
    DELETE_BOOK_LIST,
    REMOVE_BOOK_LIST_ITEM,
    REORDER_BOOK_LIST,
    SET_BOOK_IN_LISTS,
    UPDATE_BOOK_LIST,
    UPDATE_BOOK_LIST_ITEM,
} from "@/graphql/book/book-list";
import {
    BookList,
    BookListItem,
    CreateBookListInput,
    SetBookInListsResult,
    UpdateBookListInput,
    UpdateBookListItemInput,
} from "@/types/types";

// Mes listes (bibliothèque, dialogue), listes d'un profil, page de liste,
// vitrine de la fiche livre et fil (annonce d'une liste publique), XP.
const REFRESH_AFTER_CHANGE = [
    "MyBookLists",
    "UserBookLists",
    "BookList",
    "BookListItems",
    "BookListsForBook",
    "ActivityFeed",
    "GlobalActivityFeed",
    "GetUserProfile",
    "Whoami",
];

/** Mutations des listes : créer, modifier, supprimer, ranger, réordonner. */
export function useBookListMutations() {
    const options = {
        refetchQueries: REFRESH_AFTER_CHANGE,
        awaitRefetchQueries: true,
    };

    const [createMutation, { loading: isCreating }] = useMutation<
        { createBookList: BookList },
        { input: CreateBookListInput }
    >(CREATE_BOOK_LIST, options);
    const [updateMutation, { loading: isUpdating }] = useMutation<
        { updateBookList: BookList },
        { id: string; input: UpdateBookListInput }
    >(UPDATE_BOOK_LIST, options);
    const [deleteMutation, { loading: isDeleting }] = useMutation<
        { deleteBookList: boolean },
        { id: string }
    >(DELETE_BOOK_LIST, options);
    const [setInListsMutation, { loading: isSavingInLists }] = useMutation<
        { setBookInLists: SetBookInListsResult },
        { bookId: string; listIds: string[] }
    >(SET_BOOK_IN_LISTS, options);
    const [updateItemMutation, { loading: isUpdatingItem }] = useMutation<
        { updateBookListItem: Pick<BookListItem, "id" | "note"> },
        { itemId: string; input: UpdateBookListItemInput }
    >(UPDATE_BOOK_LIST_ITEM);
    const [removeItemMutation] = useMutation<
        { removeBookListItem: boolean },
        { itemId: string }
    >(REMOVE_BOOK_LIST_ITEM, options);
    const [reorderMutation, { loading: isReordering }] = useMutation<
        { reorderBookList: boolean },
        { listId: string; itemIds: string[] }
    >(REORDER_BOOK_LIST, options);

    return {
        createList: async (input: CreateBookListInput) =>
            (await createMutation({ variables: { input } })).data
                ?.createBookList,
        updateList: async (id: string, input: UpdateBookListInput) =>
            (await updateMutation({ variables: { id, input } })).data
                ?.updateBookList,
        deleteList: async (id: string) =>
            (await deleteMutation({ variables: { id } })).data?.deleteBookList,
        setBookInLists: async (bookId: string, listIds: string[]) =>
            (await setInListsMutation({ variables: { bookId, listIds } })).data
                ?.setBookInLists,
        /** Le mot ne change ni l'ordre ni le fil : le cache suffit. */
        updateItemNote: async (itemId: string, note: string | null) =>
            (
                await updateItemMutation({
                    variables: { itemId, input: { note } },
                })
            ).data?.updateBookListItem,
        removeItem: async (itemId: string) =>
            (await removeItemMutation({ variables: { itemId } })).data
                ?.removeBookListItem,
        reorder: async (listId: string, itemIds: string[]) =>
            (await reorderMutation({ variables: { listId, itemIds } })).data
                ?.reorderBookList,
        isCreating,
        isUpdating,
        isDeleting,
        isSavingInLists,
        isUpdatingItem,
        isReordering,
    };
}
