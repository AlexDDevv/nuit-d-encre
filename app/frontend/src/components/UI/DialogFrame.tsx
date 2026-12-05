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
    labelledBy?: string;
    /** Nom du dialogue quand il n'a pas de titre visible. */
    ariaLabel?: string;
    describedBy?: string;
    /** Verrou actif (défaut : vrai, pour une modale montée seulement ouverte). */
    active?: boolean;
    /** Feuille ancrée en bas de l'écran (saisie rapide sur mobile). */
    sheet?: boolean;
    /** Croix en haut à droite (défaut : vrai) ; faux si l'en-tête porte la sienne. */
    closeButton?: boolean;
    /** Envoi en cours : la croix est désactivée. */
    busy?: boolean;
    /** Largeur et habillage du panneau (défaut : `max-w-135`). */
    className?: string;
    children: ReactNode;
};

/**
 * Cadre unique des modales et boîtes de dialogue (Modal, SheetDialog,
 * favoris, abonnés, édition du profil) : voile, panneau `role="dialog"`
 * nommé, croix, focus retenu (`useModalLock`). Le contenu gère son propre
 * défilement.
 *
 * Couches : modales en `z-70`, bulles et listes déroulantes en `z-80` (elles
 * s'ouvrent dans une modale).
 */
export default function DialogFrame({
    closing,
    onClose,
    labelledBy,
    ariaLabel,
    describedBy,
    active = true,
    sheet = false,
    closeButton = true,
    busy = false,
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
                "z-70 bg-scrim/78 fixed inset-0 flex backdrop-blur-[3px]",
                sheet ? "items-end" : "items-center justify-center px-4",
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
                aria-label={labelledBy ? undefined : ariaLabel}
                aria-describedby={describedBy}
                className={cn(
                    "border-primary/40 bg-popover shadow-modal relative flex w-full flex-col overflow-hidden outline-none",
                    sheet
                        ? "max-h-[92dvh] rounded-t-2xl border-t-2"
                        : "max-h-[90dvh] rounded-2xl border-2",
                    className,
                    sheet
                        ? closing
                            ? "sheet-out"
                            : "sheet-in"
                        : closing
                          ? "modal-out"
                          : "modal-in",
                )}
            >
                {closeButton && (
                    <ModalCloseButton
                        onClick={onClose}
                        disabled={busy}
                        className="absolute right-3.5 top-3.5 z-10"
                    />
                )}
                {children}
            </div>
        </div>
    );
}
