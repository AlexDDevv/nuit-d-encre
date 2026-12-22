import { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TECHNICAL_LABEL =
    "text-xxs text-subtle-foreground tracking-label shrink-0 font-mono uppercase";

const ROW_TONES = {
    mono: {
        label: TECHNICAL_LABEL,
        value: "text-foreground/90 font-mono text-xs",
    },
    serif: {
        label: TECHNICAL_LABEL,
        value: "font-quote text-foreground text-lg",
    },
    figure: {
        label: "text-muted-foreground font-body text-sm",
        value: "text-foreground font-mono text-base font-medium",
    },
} as const;

/**
 * Ligne libellé / valeur (séparateur pointillé sauf la dernière), à poser dans
 * une `<dl>`.
 */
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
    /**
     * `mono` : notice technique ; `serif` : récapitulatif en Garamond ;
     * `figure` : libellé en toutes lettres et chiffre (résultat d'un import).
     */
    tone?: keyof typeof ROW_TONES;
}) {
    return (
        <div
            className={cn(
                "flex items-baseline justify-between gap-4 py-2.5",
                !last && "border-hairline border-b border-dashed",
            )}
        >
            <dt
                className={cn(
                    "inline-flex items-center gap-2",
                    ROW_TONES[tone].label,
                )}
            >
                {icon}
                {label}
            </dt>
            <dd className={cn("text-right", ROW_TONES[tone].value)}>{value}</dd>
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
            <dl className={cn(wide && "grid gap-x-12 sm:grid-cols-2")}>
                {children}
            </dl>
        </section>
    );
}
