import { Children } from "react";
import { useScrollFade } from "@/hooks/scroll/useScrollFade";
import { cn } from "@/lib/utils";
import { CardCarouselProps } from "@/types/types";

const CAROUSEL_ITEM = "w-44 shrink-0 snap-start";

/**
 * Bandeau de cartes qui défile en largeur, pas la page (sections de
 * découverte des fiches et du fil). Fondu sur le bord où des cartes restent
 * cachées, qui tient lieu de barre de défilement. Le rembourrage laisse la
 * place au survol (agrandissement, anneau de focus) et à l'ombre portée
 * (`shadow-lift`, sur les côtés dès `md` où l'on survole à la souris), que
 * la zone qui défile rognerait sinon ; les marges
 * négatives le retirent de la mise en page : l'espacement entre sections ne
 * change pas.
 */
export default function CardCarousel({
    children,
    itemClassName,
}: CardCarouselProps) {
    const ref = useScrollFade<HTMLDivElement>("x");

    return (
        <div
            ref={ref}
            className="scroll-fade-x no-scrollbar -mx-3 -mb-10 -mt-3 flex snap-x snap-mandatory scroll-px-3 gap-5 overflow-x-auto px-3 pb-10 pt-3 md:-mx-8 md:scroll-px-8 md:px-8"
        >
            {Children.map(children, (child) => (
                <div className={cn(CAROUSEL_ITEM, itemClassName)}>{child}</div>
            ))}
        </div>
    );
}
