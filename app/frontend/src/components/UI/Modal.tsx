import { ReactNode, useId } from "react";
import { cn } from "@/lib/utils";
import ModalCloseButton from "@/components/UI/ModalCloseButton";
import DialogFrame from "@/components/UI/DialogFrame";
import { useModalTransition } from "@/hooks/modal/useModalTransition";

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

/** Modale à en-tête titré (confirmations, formulaires courts), sur `DialogFrame`. */
export default function Modal({
    isOpen,
    onClose,
    title,
    ariaLabel,
    children,
    className,
    size = "md",
}: ModalProps) {
    const titleId = useId();
    const { mounted, closing, requestClose } = useModalTransition({
        isOpen,
        onClose,
    });

    if (!mounted) return null;

    return (
        <DialogFrame
            active={isOpen}
            closing={closing}
            onClose={requestClose}
            labelledBy={title ? titleId : undefined}
            ariaLabel={ariaLabel}
            closeButton={false}
            className={cn(sizeClasses[size], className)}
        >
            <div className="border-border flex shrink-0 items-center justify-between border-b px-6 py-4">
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
            <div className="min-h-0 overflow-y-auto p-6">{children}</div>
        </DialogFrame>
    );
}
