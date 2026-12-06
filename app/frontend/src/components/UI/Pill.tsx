import { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PillTone = "deep" | "gold" | "muted" | "warning";

const TONES: Record<PillTone, string> = {
    deep: "bg-secondary/55 text-secondary-foreground border-secondary/60",
    gold: "bg-primary/15 text-primary border-primary/40",
    muted: "bg-muted/70 text-muted-foreground border-border",
    warning: "bg-warning-subtle text-warning border-warning-border",
};

/** Étiquette pilule en petites capitales (titre, palier…). */
export default function Pill({
    tone = "deep",
    className,
    children,
}: {
    tone?: PillTone;
    className?: string;
    children: ReactNode;
}) {
    return (
        <span
            className={cn(
                "tracking-label inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase",
                TONES[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}
