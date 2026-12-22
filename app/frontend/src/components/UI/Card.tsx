import { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Carte sombre à liseré ; `glow` la fait réagir au survol (halo doré). */
export default function Card({
    glow = false,
    className,
    children,
    ...rest
}: {
    glow?: boolean;
    className?: string;
    children: ReactNode;
} & HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn(
                "border-border bg-card rounded-xl border-2 transition-all duration-200",
                glow &&
                    "hover:border-primary/55 hover:shadow-glow-gold-soft hover:-translate-y-0.5",
                className,
            )}
            {...rest}
        >
            {children}
        </div>
    );
}
