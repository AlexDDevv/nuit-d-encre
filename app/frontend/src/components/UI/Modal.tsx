import { ReactNode, useId, useRef } from "react";
import { cn } from "@/lib/utils";
import ModalCloseButton from "@/components/UI/ModalCloseButton";
import { useModalTransition } from "@/hooks/modal/useModalTransition";
import { useModalLock } from "@/hooks/modal/useModalLock";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    /** Nom du dialogue quand il n'a pas de `title` visible. */
    ariaLabel?: string;
    children: ReactNode;
    className?: string;
    size?: "sm" | "md" | "lg" | "xl";
}

const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
};

export default function Modal({
    isOpen,
    onClose,
    title,
    ariaLabel,
    children,
    className,
    size = "md",
}: ModalProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const { mounted, closing, requestClose } = useModalTransition({
        isOpen,
        onClose,
    });

    useModalLock(isOpen, requestClose, panelRef);

    if (!mounted) return null;

    return (
        // Clic sur le voile : raccourci souris, Échap ferme au clavier (useModalLock).
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
        <div
            className={cn(
                "bg-scrim/78 fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm",
                closing ? "overlay-out" : "overlay-in",
            )}
            onClick={(e) => {
                if (e.target === e.currentTarget) requestClose();
            }}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
                aria-label={title ? undefined : ariaLabel}
                tabIndex={-1}
                className={cn(
                    "relative w-full overflow-hidden rounded-xl outline-none",
                    closing ? "modal-out" : "modal-in",
                    "border-primary/40 shadow-modal border",
                    sizeClasses[size],
                    className,
                )}
            >
                {/* Header */}
                <div className="bg-popover border-border flex items-center justify-between border-b px-6 py-4">
                    {title ? (
                        <h2
                            id={titleId}
                            className="font-quote text-foreground text-xl italic"
                        >
                            {title}
                        </h2>
                    ) : (
                        <span />
                    )}
                    <ModalCloseButton onClick={requestClose} />
                </div>

                {/* Content */}
                <div className="bg-popover max-h-[calc(100vh-10rem)] overflow-y-auto p-6">
                    {children}
                </div>
            </div>
        </div>
    );
}
