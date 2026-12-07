import { ReactNode } from "react";
import BookCover from "@/components/sections/book/BookCover";
import Eyebrow from "@/components/UI/Eyebrow";
import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { authorFullName, cn } from "@/lib/utils";
import { YearBook } from "@/types/types";

/**
 * Mise en page commune : colonne centrée verticalement, marges du cadre.
 * `compact` : marges réduites et colonne calée en haut, pour un contenu qui
 * remplit l'écran (récapitulatif, longue citation).
 */
export function SlideFrame({
    kicker,
    children,
    compact = false,
    className,
}: {
    kicker?: ReactNode;
    children: ReactNode;
    compact?: boolean;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex h-full flex-col gap-6 px-7 sm:px-10",
                compact
                    ? "pt-19 justify-start gap-4 overflow-y-auto pb-6"
                    : "pt-21 justify-center pb-20",
                className,
            )}
        >
            {kicker && <SlideKicker>{kicker}</SlideKicker>}
            {children}
        </div>
    );
}

/** Amorce en italique dorée, au-dessus de la pièce maîtresse. */
export function SlideKicker({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <p
            className={cn(
                "font-quote text-gold-muted text-xl italic leading-snug",
                className,
            )}
        >
            {children}
        </p>
    );
}

const STATEMENT_SIZES = {
    md: "text-2xl",
    lg: "text-3xl",
    xl: "text-4xl",
} as const;

/** Phrase en Garamond qui commente la diapositive (ou titre du récapitulatif). */
export function SlideStatement({
    children,
    size = "lg",
    className,
    as: Tag = "p",
}: {
    children: ReactNode;
    size?: keyof typeof STATEMENT_SIZES;
    className?: string;
    as?: "p" | "h2";
}) {
    return (
        <Tag
            className={cn(
                "font-quote text-foreground leading-snug",
                STATEMENT_SIZES[size],
                className,
            )}
        >
            {children}
        </Tag>
    );
}

/** Précision discrète sous la pièce maîtresse. */
export function SlideNote({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <p className={cn("text-muted-foreground text-lg", className)}>
            {children}
        </p>
    );
}

/** Mot mis en avant dans une phrase (mois, nombre de jours). */
export function Highlight({ children }: { children: ReactNode }) {
    return <span className="text-gold-bright italic">{children}</span>;
}

/** Filet doré qui s'estompe aux deux bouts ; largeur donnée par l'appelant. */
export function SlideRule({ className }: { className: string }) {
    return <span className={cn("filet h-px", className)} aria-hidden="true" />;
}

/** Bloc second, sous un filet pointillé (défi, série, classement). */
export function SlideSection({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "border-hairline flex flex-col gap-3.5 border-t border-dashed pt-5",
                className,
            )}
        >
            {children}
        </div>
    );
}

/** Compteur en chasse fixe, à droite d'une ligne de classement. */
export function SlideCount({ children }: { children: ReactNode }) {
    return (
        <span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums tracking-wide">
            {children}
        </span>
    );
}

/** Ligne de classement : repère (rang, monogramme), nom, compteur. */
export function SlideRankRow({
    marker,
    name,
    count,
    className,
}: {
    marker: ReactNode;
    name: ReactNode;
    count: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("flex gap-3", className)}>
            {marker}
            <SlideStatement size="md" className="min-w-0 flex-1">
                {name}
            </SlideStatement>
            <SlideCount>{count}</SlideCount>
        </div>
    );
}

/** Étiquette en petites capitales mono (chiffres et lignes du récapitulatif). */
export function SlideLabel({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <Eyebrow
            className={cn(
                "text-muted-foreground tracking-label leading-normal",
                className,
            )}
        >
            {children}
        </Eyebrow>
    );
}

const FIGURE_SIZES = {
    lg: "text-9xl",
    md: "text-7xl",
} as const;

/** Le grand chiffre gravé, pièce maîtresse de chaque diapositive. */
export function BigFigure({
    value,
    label,
    size = "lg",
    className,
}: {
    value: ReactNode;
    label?: ReactNode;
    size?: keyof typeof FIGURE_SIZES;
    className?: string;
}) {
    return (
        <div className={className}>
            <p
                className={cn(
                    "font-quote digit-emboss fade-up tabular-nums leading-none",
                    FIGURE_SIZES[size],
                )}
            >
                {typeof value === "number"
                    ? value.toLocaleString("fr-FR")
                    : value}
            </p>
            {label && (
                <p
                    className={cn(
                        "font-quote text-foreground mt-1.5",
                        size === "lg" ? "text-3xl" : "text-2xl",
                    )}
                >
                    {label}
                </p>
            )}
        </div>
    );
}

/** Couverture d'un livre du bilan, cadre et ombre de vitrine. */
export function SlideCover({
    book,
    className,
}: {
    book: YearBook;
    className?: string;
}) {
    return (
        <BookCover
            coverUrl={book.coverUrl}
            title={book.title}
            author={book.author ? authorFullName(book.author) : ""}
            className={cn(
                "shadow-cover aspect-2/3 relative overflow-hidden rounded-md",
                className,
            )}
        />
    );
}

const CAPTION_SIZES = {
    sm: "text-xl",
    md: "text-2xl",
    lg: "text-3xl",
} as const;

/** Titre (coupé à quatre lignes) et auteur sous une couverture. */
export function BookCaption({
    book,
    detail,
    size = "md",
    className,
}: {
    book: YearBook;
    /** Complément après l'auteur (« 312 pages », « p. 712 »). */
    detail?: string;
    size?: keyof typeof CAPTION_SIZES;
    className?: string;
}) {
    const byline = [book.author && authorFullName(book.author), detail]
        .filter(Boolean)
        .join(" · ");
    return (
        <div className={className}>
            <TruncatedTooltip>
                <p
                    className={cn(
                        "font-quote text-foreground line-clamp-4 leading-tight",
                        CAPTION_SIZES[size],
                    )}
                >
                    {book.title}
                </p>
            </TruncatedTooltip>
            {byline && (
                <p className="text-muted-foreground mt-1 text-sm">{byline}</p>
            )}
        </div>
    );
}
