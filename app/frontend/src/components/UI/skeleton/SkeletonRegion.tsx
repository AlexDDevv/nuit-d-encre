import { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Racine de tout squelette : annonce le chargement aux lecteurs d'écran
 * (`label`, lu une fois) et n'apparaît qu'après 200 ms (`motion.css`), pour
 * qu'une réponse rapide ne fasse pas clignoter la page.
 */
export default function SkeletonRegion({
    as: Tag = "div",
    label,
    immediate = false,
    className,
    children,
}: {
    as?: "div" | "section";
    /** Ce qui charge, lu par les lecteurs d'écran (« Chargement du fil »). */
    label: string;
    /** Visible tout de suite (cible d'une transition de vue, déjà attendue). */
    immediate?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <Tag
            aria-busy="true"
            className={cn(!immediate && "skeleton-region", className)}
        >
            <span role="status" className="sr-only">
                {label}
            </span>
            {children}
        </Tag>
    );
}
