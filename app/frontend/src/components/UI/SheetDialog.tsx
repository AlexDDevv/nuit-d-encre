import { useEffect } from "react";
import { cn } from "@/lib/utils";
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

    useEffect(() => {
        if (!isOpen) return;
        document.body.style.overflow = "hidden";
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !busy) requestClose();
        };
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.body.style.overflow = "unset";
            document.removeEventListener("keydown", handleEscape);
        };
    }, [isOpen, busy, requestClose]);

    if (!mounted) return null;

    return (
        <div
            className={cn(
                "bg-scrim/78 fixed inset-0 z-50 flex backdrop-blur-sm",
                isSheet ? "items-end" : "items-center justify-center p-4",
                closing ? "overlay-out" : "overlay-in",
            )}
            onClick={close}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={ariaLabel}
                onClick={(e) => e.stopPropagation()}
                className={cn(
                    "bg-popover shadow-modal flex w-full flex-col overflow-hidden",
                    isSheet
                        ? "border-primary/40 max-h-[92dvh] rounded-t-xl border-t"
                        : "border-primary/40 max-h-[calc(100dvh-4rem)] max-w-lg rounded-xl border",
                    isSheet
                        ? closing
                            ? "sheet-out"
                            : "sheet-in"
                        : closing
                          ? "modal-out"
                          : "modal-in",
                )}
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
                            isSheet
                                ? "px-5 pb-5 pt-3"
                                : "justify-end px-6 py-4",
                        )}
                    >
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
