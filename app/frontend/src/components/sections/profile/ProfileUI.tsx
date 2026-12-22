import { ReactNode } from "react";
import { IconType } from "react-icons";

// Primitives ornementales mutualisées (réutilisées par profil, admin, legal).
export { default as Ornament } from "@/components/sections/shared/Ornament";
export { default as MoonMedallion } from "@/components/sections/shared/MoonMedallion";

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
