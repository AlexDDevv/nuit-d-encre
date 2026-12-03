import { cn } from "@/lib/utils";
import { FilterSegmentsProps } from "@/types/types";

const SEG_BASE =
    "focus-visible:ring-ring inline-flex items-center gap-2 whitespace-nowrap rounded-md border-2 px-3 py-1.5 font-body text-xs font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 cursor-pointer";
const ACTIVE = "border-primary/60 bg-secondary/45 text-primary";
const INACTIVE = "border-border text-muted-foreground hover:text-primary";

/**
 * Filtre en segments dorés (rayon réduit), un compteur par segment : statuts
 * de la bibliothèque, visibilité des listes.
 */
export default function FilterSegments<T extends string>({
    segments,
    value,
    onChange,
    ariaLabel,
}: FilterSegmentsProps<T>) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className="flex flex-wrap items-center gap-2"
        >
            {segments.map((seg) => {
                const active = value === seg.value;
                return (
                    <button
                        key={seg.value}
                        type="button"
                        onClick={() => onChange(seg.value)}
                        aria-pressed={active}
                        className={cn(SEG_BASE, active ? ACTIVE : INACTIVE)}
                    >
                        {seg.dotClass && (
                            <span
                                className={cn(
                                    "h-2 w-2 rounded-full",
                                    seg.dotClass,
                                )}
                            />
                        )}
                        {seg.label}
                        <span className="text-xxs font-mono font-medium opacity-70">
                            {seg.count}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
