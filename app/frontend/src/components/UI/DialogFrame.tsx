import { ReactNode, useRef } from "react";
import { cn } from "@/lib/utils";
import ModalCloseButton from "@/components/UI/ModalCloseButton";
import { useModalLock } from "@/hooks/modal/useModalLock";

type DialogFrameProps = {
    /** Animation de sortie en cours (`useModalTransition`). */
    closing: boolean;
    /** Fermeture : voile, croix et Échap. */
    onClose: () => void;
    /** Id du titre du dialogue. */
    labelledBy: string;
    describedBy?: string;
    /** Verrou actif (défaut : vrai, pour une modale montée seulement ouverte). */
    active?: boolean;
    /** Largeur du panneau (défaut : `max-w-135`). */
    className?: string;
    children: ReactNode;
};

/**
 * Cadre des modales maison à en-tête orné (favoris, abonnés) : voile, panneau
 * `role="dialog"` nommé par son titre, croix, focus retenu (`useModalLock`).
 * Le contenu gère son propre défilement.
 */
export default function DialogFrame({
    closing,
    onClose,
    labelledBy,
    describedBy,
    active = true,
    className = "max-w-135",
    children,
}: DialogFrameProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    useModalLock(active, onClose, panelRef);

    return (
        // Clic sur le voile : raccourci souris, Échap ferme au clavier (useModalLock).
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div
            className={cn(
                "z-70 bg-scrim/78 fixed inset-0 flex items-center justify-center px-4 backdrop-blur-[3px]",
                closing ? "overlay-out" : "overlay-in",
            )}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                tabIndex={-1}
                aria-labelledby={labelledBy}
                aria-describedby={describedBy}
                className={cn(
                    "border-primary/40 bg-popover shadow-modal relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border-2 outline-none",
                    className,
                    closing ? "modal-out" : "modal-in",
                )}
            >
                <ModalCloseButton
                    onClick={onClose}
                    className="absolute right-3.5 top-3.5 z-10"
                />
                {children}
            </div>
        </div>
    );
}
