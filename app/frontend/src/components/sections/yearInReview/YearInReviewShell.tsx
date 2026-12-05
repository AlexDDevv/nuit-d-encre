import { ReactNode, useRef } from "react";
import ModalCloseButton from "@/components/UI/ModalCloseButton";
import { useModalLock } from "@/hooks/modal/useModalLock";

/**
 * Cadre plein écran du bilan : tout l'écran sur mobile, format portrait
 * centré au-delà, avec un bouton fermer. Défilement de la page bloqué, Échap
 * ferme. `before` / `after` : commandes posées de part et d'autre du cadre.
 */
export default function YearInReviewShell({
    label,
    onClose,
    before,
    after,
    children,
}: {
    label: string;
    onClose: () => void;
    before?: ReactNode;
    after?: ReactNode;
    children: ReactNode;
}) {
    const dialogRef = useRef<HTMLDivElement>(null);
    useModalLock(true, onClose, dialogRef);

    return (
        <div
            ref={dialogRef}
            tabIndex={-1}
            className="bg-scrim fixed inset-0 z-50 flex items-center justify-center gap-6 outline-none"
            role="dialog"
            aria-modal="true"
            aria-label={label}
        >
            {before}
            <section className="bg-background candle-vignette grain md:border-border md:shadow-modal relative h-full w-full overflow-hidden md:aspect-[9/16] md:h-[min(92vh,900px)] md:w-auto md:rounded-2xl md:border">
                <ModalCloseButton
                    onClick={onClose}
                    className="absolute right-4 top-8 z-20 size-11"
                />
                {children}
            </section>
            {after}
        </div>
    );
}
