import Button from "@/components/UI/Button/Button";
import { useIsBelow } from "@/hooks/responsive/useMediaQuery";
import { SheetDialogActionsProps } from "@/types/types";

/**
 * Pied d'une `SheetDialog` : sur mobile, l'action principale seule et pleine
 * largeur (la poignée et la croix ferment la feuille) ; en modale, « Annuler »
 * puis l'action.
 */
export default function SheetDialogActions({
    submitLabel,
    onSubmit,
    onCancel,
    busy,
    disabled = false,
}: SheetDialogActionsProps) {
    const isSheet = useIsBelow("md");
    const label = busy ? "Enregistrement…" : submitLabel;

    if (isSheet) {
        return (
            <Button
                variant="primary"
                size="lg"
                className="h-12 flex-1"
                loading={busy}
                disabled={busy || disabled}
                onClick={onSubmit}
            >
                {label}
            </Button>
        );
    }
    return (
        <>
            <Button variant="text" size="md" onClick={onCancel} disabled={busy}>
                Annuler
            </Button>
            <Button
                variant="primary"
                size="lg"
                className="min-w-45 h-11"
                loading={busy}
                disabled={busy || disabled}
                onClick={onSubmit}
            >
                {label}
            </Button>
        </>
    );
}
