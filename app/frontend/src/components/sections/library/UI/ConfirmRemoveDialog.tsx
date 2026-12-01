import { FaTrashCan } from "react-icons/fa6";
import Banner from "@/components/UI/Banner/Banner";
import Button from "@/components/UI/Button/Button";
import Modal from "@/components/UI/Modal";
import BookCover from "@/components/sections/book/BookCover";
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
    loading,
    title,
    author,
    coverUrl,
    noteCount,
    readingNumber = 1,
}: ConfirmRemoveDialogProps) {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onCancel}
            title="Retirer de vos rayons ?"
            size="sm"
        >
            <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                    <span className="bg-background h-16.5 relative w-11 shrink-0 overflow-hidden rounded-md">
                        <BookCover
                            coverUrl={coverUrl}
                            title={title}
                            author={author}
                            compact
                            className="absolute inset-0"
                        />
                    </span>
                    <span className="min-w-0">
                        <span className="font-quote text-foreground block text-lg italic leading-snug">
                            {title}
                        </span>
                        <span className="text-muted-foreground font-body block text-xs">
                            {author}
                        </span>
                    </span>
                </div>
                {!!noteCount && (
                    <Banner
                        variant="warning"
                        title={notesLossWarning(noteCount)}
                        className="max-w-none"
                    >
                        {readingNumber > 1
                            ? "Le carnet de lecture disparaît avec le livre, relectures comprises."
                            : "Le carnet de lecture disparaît avec le livre."}
                    </Banner>
                )}
                <div className="border-border -mx-6 -mb-6 flex flex-wrap justify-end gap-3 border-t px-6 py-4">
                    <Button
                        variant="text"
                        size="lg"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Annuler
                    </Button>
                    <Button
                        variant="destructive"
                        size="lg"
                        className="gap-2"
                        onClick={onConfirm}
                        loading={loading}
                        disabled={loading}
                        leftIcon={<FaTrashCan size={13} aria-hidden="true" />}
                    >
                        Retirer
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
