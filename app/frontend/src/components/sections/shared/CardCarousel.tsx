import { Children } from "react";
import { cn } from "@/lib/utils";
import { CardCarouselProps } from "@/types/types";

const CAROUSEL_ITEM = "w-44 shrink-0 snap-start";

/**
 * Bandeau de cartes qui défile en largeur, pas la page (sections de
 * découverte des fiches et du fil). Le rembourrage laisse la place au survol
 * (agrandissement, ombre) et à l'anneau de focus.
 */
export default function CardCarousel({
    children,
    itemClassName,
}: CardCarouselProps) {
    return (
        <div className="-mx-3 -my-3 flex snap-x snap-mandatory scroll-px-3 gap-5 overflow-x-auto px-3 py-3">
            {Children.map(children, (child) => (
                <div className={cn(CAROUSEL_ITEM, itemClassName)}>{child}</div>
            ))}
        </div>
    );
}
