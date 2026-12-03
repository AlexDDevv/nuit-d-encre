import { ConfirmDialog } from "@/components/UI/ConfirmDialog";
import BookIdentity from "@/components/sections/book/BookIdentity";
import FavoriteBookModal from "@/components/sections/library/FavoriteBookModal";
import { shelfRemovalWarning } from "@/lib/readingSession";
import { authorFullName } from "@/lib/utils";
import { LibraryCardDialogsProps } from "@/types/types";

/** Retrait des rayons et gestion des favoris, communs aux vues Grille et Liste. */
export default function LibraryCardDialogs({
    id,
    book,
    isFavorite = false,
    favoriteRank = null,
    noteCount,
    readingNumber,
    handleDeleteUserBook,
    isDeletingUserBook,
    confirming,
    onCloseConfirm,
    favOpen,
    onCloseFav,
}: LibraryCardDialogsProps) {
    return (
        <>
            <ConfirmDialog
                open={confirming}
                onCancel={onCloseConfirm}
                onConfirm={() => handleDeleteUserBook?.(id)}
                loading={isDeletingUserBook}
                title="Retirer de vos rayons ?"
                confirmLabel="Retirer"
                warning={shelfRemovalWarning(noteCount, readingNumber ?? 1)}
            >
                <BookIdentity
                    title={book.title}
                    author={authorFullName(book.author)}
                    coverUrl={book.coverUrl}
                />
            </ConfirmDialog>
            <FavoriteBookModal
                isOpen={favOpen}
                onClose={onCloseFav}
                userBookId={id}
                book={book}
                isFavorite={isFavorite}
                favoriteRank={favoriteRank}
            />
        </>
    );
}
