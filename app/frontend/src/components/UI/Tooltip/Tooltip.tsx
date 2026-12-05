import { forwardRef } from "react";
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
            open,
            onOpenChange,
        },
        ref,
    ) => {
        // Sans contenu, la bulle reste fermée mais l'arbre ne change pas :
        // basculer `content` (barre latérale repliée) ne remonte pas l'enfant.
        return (
            <TooltipPrimitive.Root
                delayDuration={delay}
                open={content ? open : false}
                onOpenChange={onOpenChange}
            >
                <TooltipPrimitive.Trigger
                    asChild
                    ref={ref as React.Ref<HTMLButtonElement>}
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
        <TooltipPrimitive.Provider delayDuration={300} skipDelayDuration={300}>
            {children}
        </TooltipPrimitive.Provider>
    );
}
