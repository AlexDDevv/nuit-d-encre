import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { cn } from "@/lib/utils";
import { TruncatedCellProps } from "@/types/types";

/**
 * Texte libre d'une cellule de tableau admin (titre, nom, pseudo, email) :
 * borné par la largeur maximale passée en `className`, coupé au-delà, avec
 * le texte entier en bulle au survol. Sans borne, une cellule s'élargit à la
 * longueur de son texte et le tableau déborde.
 */
export default function TruncatedCell({
    children,
    className,
}: TruncatedCellProps) {
    return (
        <TruncatedTooltip>
            <span
                className={cn(
                    "inline-block max-w-full truncate align-bottom",
                    className,
                )}
            >
                {children}
            </span>
        </TruncatedTooltip>
    );
}
