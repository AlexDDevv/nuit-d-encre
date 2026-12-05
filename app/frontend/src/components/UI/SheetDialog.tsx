import { cn } from "@/lib/utils";
import DialogFrame from "@/components/UI/DialogFrame";
import ModalCloseButton from "@/components/UI/ModalCloseButton";
import { useModalTransition } from "@/hooks/modal/useModalTransition";
import { useIsBelow } from "@/hooks/responsive/useMediaQuery";
import { SheetDialogProps } from "@/types/types";

/**
 * Dialogue de saisie rapide : feuille ancrée en bas de l'écran sur mobile
 * (poignée, pouce à portée), modale centrée à partir de `md`. En-tête et pied
 * restent fixes, le corps défile.
 */
export default function SheetDialog({
    isOpen,
    onClose,
    ariaLabel,
    header,
    children,
    footer,
    busy = false,
}: SheetDialogProps) {
    const isSheet = useIsBelow("md");
    const { mounted, closing, requestClose } = useModalTransition({
        isOpen,
        onClose,
    });
    const close = busy ? () => {} : requestClose;

    if (!mounted) return null;

    return (
        <DialogFrame
            active={isOpen}
            closing={closing}
            onClose={close}
            ariaLabel={ariaLabel}
            sheet={isSheet}
            closeButton={false}
            className={isSheet ? "" : "max-w-lg"}
        >
            {isSheet && (
                <span
                    aria-hidden="true"
                    className="bg-muted mb-0.5 mt-2.5 h-1 w-10 self-center rounded-full"
                />
            )}
            <div
                className={cn(
                    "border-border flex items-start justify-between gap-3 border-b",
                    isSheet ? "px-5 pb-3.5 pt-2" : "py-4.5 px-6",
                )}
            >
                <div className="min-w-0">{header}</div>
                <ModalCloseButton
                    onClick={close}
                    disabled={busy}
                    className="size-11"
                />
            </div>
            <div
                className={cn(
                    "flex flex-col gap-5 overflow-y-auto",
                    isSheet ? "p-5" : "gap-5.5 p-6",
                )}
            >
                {children}
            </div>
            {footer && (
                <div
                    className={cn(
                        "border-border flex items-center gap-3 border-t",
                        isSheet ? "px-5 pb-5 pt-3" : "justify-end px-6 py-4",
                    )}
                >
                    {footer}
                </div>
            )}
        </DialogFrame>
    );
}
