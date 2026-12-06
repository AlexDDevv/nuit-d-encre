import { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Bloc de chargement : fond `muted` et reflet doré qui le balaie (`motion.css`).
 * Masqué aux lecteurs d'écran : c'est la `SkeletonRegion` autour qui annonce le
 * chargement. Forme et taille par `className` (`rounded-full`, `aspect-2/3`…).
 */
function Skeleton({ className, ...props }: ComponentProps<"div">) {
    return (
        <div
            aria-hidden="true"
            className={cn("skeleton rounded-md", className)}
            {...props}
        />
    );
}

export { Skeleton };
