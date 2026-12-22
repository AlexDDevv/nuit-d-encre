import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatChipProps } from "@/types/types";

/** Pastille de compteur d'un en-tête de collection (livres, listes). */
export default function StatChip({
    value,
    label,
    dotClass,
    icon: Icon,
    primary,
}: StatChipProps) {
    return (
        <span
            className={cn(
                "font-body inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs",
                primary
                    ? "border-primary/40 text-primary bg-primary/12"
                    : "border-border text-muted-foreground bg-popover/60",
            )}
        >
            {dotClass && (
                <span className={cn("h-2 w-2 rounded-full", dotClass)} />
            )}
            {Icon && <Icon size={12} aria-hidden="true" />}
            <span className="text-foreground font-mono font-medium">
                {formatNumber(value)}
            </span>
            <span className="opacity-85">{label}</span>
        </span>
    );
}
