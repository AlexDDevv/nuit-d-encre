import { Children } from "react";
import { useScrollFade } from "@/hooks/scroll/useScrollFade";
import { cn } from "@/lib/utils";
import { CardCarouselProps } from "@/types/types";

const CAROUSEL_ITEM = "w-44 shrink-0 snap-start";

/**
 * Bandeau de cartes qui défile en largeur, pas la page (sections de
 * découverte des fiches et du fil). Fondu sur le bord où des cartes restent
 * cachées. Le rembourrage laisse la place au survol (agrandissement, anneau
 * de focus) et, en bas, à l'ombre portée (`shadow-lift`), que la zone qui
 * défile rognerait sinon.
 */
export default function CardCarousel({
    children,
    itemClassName,
}: CardCarouselProps) {
    const ref = useScrollFade<HTMLDivElement>("x");

    return (
        <div
            ref={ref}
            className="scroll-fade-x -mx-3 -mt-3 flex snap-x snap-mandatory scroll-px-3 gap-5 overflow-x-auto px-3 pb-12 pt-3"
        >
            {Children.map(children, (child) => (
                <div className={cn(CAROUSEL_ITEM, itemClassName)}>{child}</div>
            ))}
        </div>
    );
}
