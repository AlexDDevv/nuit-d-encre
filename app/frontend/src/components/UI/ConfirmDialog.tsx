import { LuTrash2, LuTriangleAlert } from "react-icons/lu";
import Modal from "@/components/UI/Modal";
import Button from "@/components/UI/Button/Button";
import { ConfirmDialogProps } from "@/types/types";

/**
 * Seule boîte de confirmation de l'application : question en en-tête de la
 * modale, contenu libre (rappel de l'élément), avertissement facultatif, puis
 * « Annuler » et l'action à parts égales. `danger` (défaut) pour une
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
                <div className="border-warning-border bg-warning-surface mt-4 flex items-start gap-2.5 rounded-lg border px-3 py-2.5">
                    <LuTriangleAlert
                        size={16}
                        className="text-warning mt-0.5 shrink-0"
                        aria-hidden="true"
                    />
                    <p className="font-body text-warning text-sm leading-snug">
                        {warning}
                    </p>
                </div>
            )}
            <div className="mt-6 grid grid-cols-2 gap-3">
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
                        danger ? (
                            <LuTrash2 size={15} aria-hidden="true" />
                        ) : undefined
                    }
                >
                    {confirmLabel}
                </Button>
            </div>
        </Modal>
    );
}
