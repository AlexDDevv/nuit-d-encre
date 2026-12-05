import { Book, CreateBookInput, UpdateBookInput } from "@/types/types";
import { useMutation } from "@apollo/client";
import {
    CREATE_BOOK,
    DELETE_BOOK,
    FIND_BOOK_COVER,
    GET_BOOKS,
    UPDATE_BOOK,
} from "@/graphql/book/book";

/**
 * Hook providing all GraphQL mutations related to books.
 *
 * @description
 * This hook encapsulates the logic for creating, updating, and deleting a book.
 * It uses Apollo Client's `useMutation` and exposes loading states,
 * errors, as well as functions to reset them.
 *
 * @returns {Object} An object containing mutation functions and their states.
 * - createBook(book: CreateBookInput): Promise<{ id: string; title: string } | undefined>
 * - isCreatingBook: boolean
 * - createBookError: ApolloError | undefined
 * - resetCreateBookError(): void
 * - updateBook(id: string, book: Omit<UpdateBookInput, "id">): Promise<Book | undefined>
 * - isUpdatingBook: boolean
 * - updateBookError: ApolloError | undefined
 * - resetUpdateBookError(): void
 * - deleteBook(bookId: string): Promise<void>
 * - isDeletingBook: boolean
 * - deleteBookError: ApolloError | undefined
 * - resetDeleteBookError(): void
 *
 * @example
 * ```ts
 * import { useBookMutations } from "@/hooks/...";
 *
 * const {
 *   createBook,
 *   isCreatingBook,
 *   createBookError,
 *   resetCreateBookError,
 *   updateBook,
 *   isUpdatingBook,
 *   updateBookError,
 *   resetUpdateBookError,
 *   deleteBook,
 *   isDeletingBook,
 *   deleteBookError,
 *   resetDeleteBookError,
 * } = useBookMutations();
 *
 * // Create a book
 * const created = await createBook({
 *   title: "The Cat and the Code",
 *   description: "A guide for feline developers.",
 *   public: true,
 *   category: 1,
 * } as CreateBookInput);
 * console.log(created?.id);
 *
 * // Update a book
 * await updateBook("bookId", { title: "Updated title" });
 *
 * // Delete a book
 * await deleteBook("bookId");
 * ```
 */

export function useBookMutations() {
    // ************************ CREATE ************************
    const [
        createBookMutation,
        {
            loading: isCreatingBook,
            error: createBookError,
            reset: resetCreateBookError,
        },
    ] = useMutation(CREATE_BOOK, {
        refetchQueries: [{ query: GET_BOOKS }],
    });

    const addBook = async (
        book: CreateBookInput,
    ): Promise<{ id: string; title: string } | undefined> => {
        const result = await createBookMutation({
            variables: { data: book },
        });
        return result.data?.createBook;
    };

    // ************************ UPDATE ************************
    const [
        updateBookMutation,
        {
            loading: isUpdatingBook,
            error: updateBookError,
            reset: resetUpdateBookError,
        },
    ] = useMutation<{ updateBook: Book }, { data: UpdateBookInput }>(
        UPDATE_BOOK,
        {
            refetchQueries: [{ query: GET_BOOKS }],
        },
    );

    const updateBook = async (
        id: string,
        book: Omit<UpdateBookInput, "id">,
    ): Promise<Book | undefined> => {
        const result = await updateBookMutation({
            variables: {
                data: {
                    ...book,
                    id,
                },
            },
        });
        return result.data?.updateBook;
    };

    // ************************ DELETE ************************
    const [
        deleteBookMutation,
        {
            loading: isDeletingBook,
            error: deleteBookError,
            reset: resetDeleteBookError,
        },
    ] = useMutation(DELETE_BOOK, {
        refetchQueries: [{ query: GET_BOOKS }],
    });

    const deleteBook = async (bookId: string) => {
        await deleteBookMutation({
            variables: { bookId },
        });
    };

    // ************************ COVER ************************
    // La mutation renvoie { id, coverUrl } : le cache Apollo met la fiche à
    // jour sans refetch.
    const [findBookCoverMutation, { loading: isFindingBookCover }] =
        useMutation<{ findBookCover: Pick<Book, "id" | "coverUrl"> }>(
            FIND_BOOK_COVER,
        );

    const findBookCover = async (bookId: string) => {
        await findBookCoverMutation({ variables: { bookId } });
    };

    return {
        // create
        createBook: addBook,
        isCreatingBook,
        createBookError,
        resetCreateBookError,

        // update
        updateBook,
        isUpdatingBook,
        updateBookError,
        resetUpdateBookError,

        // delete
        deleteBook,
        isDeletingBook,
        deleteBookError,
        resetDeleteBookError,

        // cover
        findBookCover,
        isFindingBookCover,
    };
}
