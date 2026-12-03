import { ConfirmDialog } from "@/components/UI/ConfirmDialog";
import BookIdentity from "@/components/sections/book/BookIdentity";
import { notesLossWarning } from "@/lib/readingSession";
import { ConfirmRemoveDialogProps } from "@/types/types";

/**
 * Confirmation du retrait d'un ouvrage depuis la vue Liste : rappel du livre
 * et, s'il porte des notes, avertissement qu'elles partent avec lui.
 */
export default function ConfirmRemoveDialog({
    isOpen,
    onCancel,
    onConfirm,
    loading = false,
    title,
    author,
    coverUrl,
    noteCount,
    readingNumber = 1,
}: ConfirmRemoveDialogProps) {
    return (
        <ConfirmDialog
            open={isOpen}
            onCancel={onCancel}
            onConfirm={onConfirm}
            loading={loading}
            title="Retirer de vos rayons ?"
            confirmLabel="Retirer"
            warning={
                noteCount
                    ? `${notesLossWarning(noteCount)} ${
                          readingNumber > 1
                              ? "Le carnet de lecture disparaît avec le livre, relectures comprises."
                              : "Le carnet de lecture disparaît avec le livre."
                      }`
                    : undefined
            }
        >
            <BookIdentity title={title} author={author} coverUrl={coverUrl} />
        </ConfirmDialog>
    );
}
