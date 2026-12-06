import { ReactNode, useRef } from "react";
import { useLocation } from "react-router-dom";
import Button from "@/components/UI/Button/Button";
import Eyebrow from "@/components/UI/Eyebrow";
import Logo from "@/components/UI/Logo";
import ModalCloseButton from "@/components/UI/ModalCloseButton";
import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useModalLock } from "@/hooks/modal/useModalLock";
import { loginHref, registerHref } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** En-tête du lien partagé, pour un visiteur sans compte (au-delà de `md`). */
function VisitorHeader() {
    const { pathname } = useLocation();
    return (
        <header className="h-18 absolute inset-x-0 top-0 hidden items-center justify-between px-10 md:flex">
            <Logo to="/" compact />
            <nav aria-label="Compte" className="flex items-center gap-3">
                <Button to={loginHref(pathname)} variant="outline">
                    Se connecter
                </Button>
                <Button to={registerHref(pathname)} variant="primary">
                    Créer un compte
                </Button>
            </nav>
        </header>
    );
}

/**
 * Cadre plein écran du bilan : tout l'écran sur mobile, format portrait
 * centré au-delà, surtitre et bouton fermer en tête. Défilement de la page
 * bloqué, Échap ferme. `before` / `after` : commandes de part et d'autre du
 * cadre. Un visiteur sans compte voit la page du site (en-tête, connexion)
 * plutôt qu'un voile.
 */
export default function YearInReviewShell({
    label,
    eyebrow,
    onClose,
    before,
    after,
    busy,
    children,
}: {
    label: string;
    eyebrow: string;
    onClose: () => void;
    before?: ReactNode;
    after?: ReactNode;
    busy?: boolean;
    children: ReactNode;
}) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const { user } = useAuthContext();
    useModalLock(true, onClose, dialogRef);

    return (
        <div
            ref={dialogRef}
            tabIndex={-1}
            className={cn(
                "fixed inset-0 z-50 flex items-center justify-center gap-7 outline-none",
                user ? "bg-scrim/80" : "bg-background candle-vignette md:pt-18",
            )}
            role="dialog"
            aria-modal="true"
            aria-label={label}
        >
            {!user && <VisitorHeader />}
            {before}
            <section
                aria-busy={busy || undefined}
                className="bg-background candle-vignette grain md:border-primary/40 md:shadow-modal md:aspect-9/16 md:max-h-225 md:h-11/12 relative h-full w-full overflow-hidden md:w-auto md:rounded-xl md:border"
            >
                <div className="absolute inset-x-5 right-2 top-6 z-20 flex items-center justify-between gap-3">
                    <TruncatedTooltip>
                        <Eyebrow className="tracking-ornament min-w-0 truncate">
                            {eyebrow}
                        </Eyebrow>
                    </TruncatedTooltip>
                    <ModalCloseButton onClick={onClose} className="size-11" />
                </div>
                {children}
            </section>
            {after}
        </div>
    );
}
