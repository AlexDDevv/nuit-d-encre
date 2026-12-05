import type { ReactElement, ReactNode } from "react";

export type TooltipPosition = "top" | "bottom" | "left" | "right";

export interface TooltipProps {
    /** Contenu de la bulle. Vide : la bulle ne s'ouvre pas. */
    content: ReactNode;
    /** Un seul élément qui transmet sa ref (lien, bouton, span…) : il devient le déclencheur. */
    children: ReactElement;
    position?: TooltipPosition;
    /** Délai d'ouverture en ms (défaut : celui du `TooltipProvider`). */
    delay?: number;
    className?: string;
    /** Écart en px entre le déclencheur et la tooltip (défaut : 6) */
    gap?: number;
    /** Ouverture contrôlée (voir `TruncatedTooltip`). */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

export interface TruncatedTooltipProps extends Omit<
    TooltipProps,
    "content" | "open" | "onOpenChange"
> {
    /** Contenu de la bulle (défaut : le texte de l'élément). */
    content?: ReactNode;
    /** Ouvre la bulle même sans troncature (barre latérale repliée). */
    force?: boolean;
}
