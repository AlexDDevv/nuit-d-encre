import { cn } from "@/lib/utils";
import { IconMedallionProps } from "@/types/types";

/** Icône dorée dans un médaillon (état vide, zone de dépôt). */
export default function IconMedallion({
    size = "md",
    children,
}: IconMedallionProps) {
    return (
        <span
            className={cn(
                "ring-primary/25 bg-secondary/30 text-primary grid shrink-0 place-items-center rounded-full ring-1",
                size === "md" ? "h-12 w-12" : "h-11 w-11",
            )}
        >
            {children}
        </span>
    );
}
