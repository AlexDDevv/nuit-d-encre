import { LuTrash2 } from "react-icons/lu";
import Modal from "@/components/UI/Modal";
import Button from "@/components/UI/Button/Button";
import StateNote from "@/components/UI/StateNote";
import { ConfirmDialogProps } from "@/types/types";

/**
 * Seule boîte de confirmation de l'application : question en en-tête de la
 * modale, contenu libre (rappel de l'élément), avertissement facultatif, puis
 * « Annuler » et l'action à parts égales, empilés sur mobile. `danger` (défaut) pour une
 * suppression, `default` pour une action réversible.
 */
export function ConfirmDialog({
    open,
    onCancel,
    onConfirm,
    title,
    children,
    confirmLabel = "Supprimer",
    warning,
    loading = false,
    tone = "danger",
    confirmIcon,
}: ConfirmDialogProps) {
    const danger = tone === "danger";
    return (
        <Modal isOpen={open} onClose={onCancel} title={title} size="sm">
            {children && (
                <div className="font-body text-muted-foreground text-sm leading-relaxed">
                    {children}
                </div>
            )}
            {warning && (
                <StateNote tone="warning" className="mt-4">
                    {warning}
                </StateNote>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:grid sm:grid-cols-2 sm:gap-3">
                <Button
                    variant="outline"
                    fullWidth
                    onClick={onCancel}
                    disabled={loading}
                >
                    Annuler
                </Button>
                <Button
                    variant={danger ? "destructive" : "primary"}
                    fullWidth
                    onClick={onConfirm}
                    disabled={loading}
                    loading={loading}
                    leftIcon={
                        confirmIcon ??
                        (danger ? (
                            <LuTrash2 size={15} aria-hidden="true" />
                        ) : undefined)
                    }
                >
                    {confirmLabel}
                </Button>
            </div>
        </Modal>
    );
}
