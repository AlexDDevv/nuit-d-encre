import { ReactNode } from "react";
import { IconType } from "react-icons";
import { cn } from "@/lib/utils";

// Primitives ornementales mutualisées (réutilisées par profil, admin, legal).
export { default as Ornament } from "@/components/sections/shared/Ornament";
export { default as MoonMedallion } from "@/components/sections/shared/MoonMedallion";

/** Carte sombre à liseré, optionnellement réactive au survol (halo doré). */
export function Card({
    glow = true,
    className,
    children,
    ...rest
}: {
    glow?: boolean;
    className?: string;
    children: ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) {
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

/** En-tête de section : icône dorée + titre en capitales espacées. */
export function SectionHeading({
    icon: Icon,
    children,
    right,
    headingId,
}: {
    icon?: IconType;
    children: ReactNode;
    right?: ReactNode;
    /** Pour un `aria-labelledby` sur la section. */
    headingId?: string;
}) {
    return (
        <div className="mb-4 flex items-end justify-between gap-3">
            <div className="flex items-center gap-2.5">
                {Icon && <Icon className="text-primary/80" size={18} />}
                <h2
                    id={headingId}
                    className="text-foreground/90 font-quote tracking-caps text-xl font-medium uppercase"
                >
                    {children}
                </h2>
            </div>
            {right}
        </div>
    );
}
