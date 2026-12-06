import { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Ligne clé/valeur d'une notice monospace (séparateur pointillé sauf la dernière). */
export function NoticeRow({
    label,
    value,
    icon,
    last,
    tone = "mono",
}: {
    label: string;
    value: ReactNode;
    icon?: ReactNode;
    last?: boolean;
    /** Valeur en chasse fixe (notice technique) ou en Garamond (récapitulatif). */
    tone?: "mono" | "serif";
}) {
    return (
        <div
            className={cn(
                "flex items-baseline justify-between gap-4 py-2.5",
                !last && "border-hairline border-b border-dashed",
            )}
        >
            <span className="text-xxs text-subtle-foreground tracking-label inline-flex shrink-0 items-center gap-2 font-mono uppercase">
                {icon}
                {label}
            </span>
            <span
                className={cn(
                    "text-right",
                    tone === "mono"
                        ? "text-foreground/90 font-mono text-xs"
                        : "font-quote text-foreground text-lg",
                )}
            >
                {value}
            </span>
        </div>
    );
}

/** Valeur absente, affichée « manquant » en ambre. */
export function Missing() {
    return (
        <span className="text-warning font-mono text-xs italic">manquant</span>
    );
}

/**
 * Panneau « notice » monospace des pages détail (livre/auteur) : coque encadrée,
 * en-tête à filet, et lignes clé/valeur passées en children.
 */
export default function NoticePanel({
    title,
    wide = false,
    children,
}: {
    title: string;
    /** Lignes sur deux colonnes, pour une notice en pleine largeur. */
    wide?: boolean;
    children: ReactNode;
}) {
    return (
        <section className="border-border bg-card/60 self-start rounded-xl border-2 p-6">
            <div className="mb-3 flex items-center gap-2.5">
                <span className="text-gold-muted tracking-caps font-mono text-xs uppercase">
                    {title}
                </span>
                <span className="bg-primary/20 h-px flex-1" />
            </div>
            <div className={cn(wide && "grid gap-x-12 sm:grid-cols-2")}>
                {children}
            </div>
        </section>
    );
}
