import { forwardRef, useRef } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { tooltipContentClass } from "./Tooltip.style";
import type { TooltipProps } from "./Tooltip.type";
import { cn } from "@/lib/utils";

/**
 * Bulle d'aide (Radix) : s'ouvre au survol et au focus clavier, jamais au
 * toucher, se ferme sur Échap ou au clic, reste ouverte quand le pointeur la
 * survole et se replace seule au bord de l'écran. Le déclencheur est l'enfant
 * lui-même (pas de div autour), qui reçoit `aria-describedby` à l'ouverture.
 * Ne remplace pas un nom accessible : un bouton à icône garde son `aria-label`.
 */
export const Tooltip = forwardRef<HTMLElement, TooltipProps>(
    (
        {
            content,
            position = "top",
            children,
            className,
            delay,
            gap = 6,
            canOpen,
        },
        ref,
    ) => {
        // Refuser l'ouverture en amont (événement marqué `defaultPrevented`,
        // que Radix ignore) plutôt qu'en la contrôlant : une ouverture refusée
        // par `open={false}` laisserait le fournisseur en mode « sans délai ».
        // Sans contenu, la bulle ne s'ouvre pas mais l'arbre ne change pas :
        // basculer `content` (barre latérale repliée) ne remonte pas l'enfant.
        const allowed = useRef(false);
        const check = () => !!content && (canOpen?.() ?? true);

        return (
            <TooltipPrimitive.Root delayDuration={delay}>
                <TooltipPrimitive.Trigger
                    asChild
                    ref={ref as React.Ref<HTMLButtonElement>}
                    onPointerEnter={() => {
                        allowed.current = check();
                    }}
                    onPointerMove={(e) => {
                        if (!allowed.current) e.preventDefault();
                    }}
                    onFocus={(e) => {
                        if (!check()) e.preventDefault();
                    }}
                >
                    {children}
                </TooltipPrimitive.Trigger>
                <TooltipPrimitive.Portal>
                    <TooltipPrimitive.Content
                        side={position}
                        sideOffset={gap}
                        collisionPadding={8}
                        className={cn(tooltipContentClass, className)}
                    >
                        {content}
                    </TooltipPrimitive.Content>
                </TooltipPrimitive.Portal>
            </TooltipPrimitive.Root>
        );
    },
);

Tooltip.displayName = "Tooltip";

/** Fournisseur unique (main.tsx) : délai commun, et passage d'une bulle à la voisine sans délai. */
export function TooltipProvider({ children }: { children: React.ReactNode }) {
    return (
        <TooltipPrimitive.Provider delayDuration={200} skipDelayDuration={300}>
            {children}
        </TooltipPrimitive.Provider>
    );
}
