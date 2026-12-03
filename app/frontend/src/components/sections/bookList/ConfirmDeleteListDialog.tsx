import { LuTrash2 } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import Modal from "@/components/UI/Modal";
import { bookCountLabel } from "@/lib/bookList";
import { ConfirmDeleteListDialogProps } from "@/types/types";

/** Confirmation avant de supprimer une liste (les livres restent au catalogue). */
export default function ConfirmDeleteListDialog({
    isOpen,
    onCancel,
    onConfirm,
    loading,
    list,
}: ConfirmDeleteListDialogProps) {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onCancel}
            title="Supprimer la liste ?"
            size="sm"
        >
            <div className="flex flex-col gap-4">
                <p className="font-quote text-foreground text-lg italic">
                    {list.name}
                </p>
                <p className="text-muted-foreground font-body text-sm">
                    {bookCountLabel(list.itemCount)} : les livres restent au
                    catalogue et dans vos rayons, seule la liste disparaît.
                </p>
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
                        onClick={onConfirm}
                        loading={loading}
                        disabled={loading}
                        leftIcon={<LuTrash2 aria-hidden="true" />}
                    >
                        Supprimer
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
