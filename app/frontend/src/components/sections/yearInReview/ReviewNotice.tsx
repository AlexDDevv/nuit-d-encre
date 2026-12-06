import { ReactNode } from "react";
import { cva } from "class-variance-authority";
import { SlideFrame, SlideKicker, SlideRule } from "./SlideParts";

const medalVariants = cva(
    "grid size-20 shrink-0 place-items-center rounded-full border",
    {
        variants: {
            tone: {
                info: "border-info-border bg-info-subtle text-info",
                reward: "border-reward-border bg-reward-subtle text-reward shadow-glow-gold",
                error: "border-error-border bg-error-subtle text-error",
            },
        },
    },
);

export type ReviewNoticeProps = {
    /** Icône du médaillon, teinté par `tone`. */
    medal?: ReactNode;
    tone?: "info" | "reward" | "error";
    /** À la place du médaillon : amorce italique et filet. */
    eyebrow?: ReactNode;
    title: string;
    lead: ReactNode;
    children?: ReactNode;
    actions?: ReactNode;
};

/**
 * Écran sans diapositive du bilan (année vide, bilan fermé, privé, erreur) :
 * médaillon ou surtitre, titre, mot d'accompagnement et actions empilées.
 */
export default function ReviewNotice({
    medal,
    tone,
    eyebrow,
    title,
    lead,
    children,
    actions,
}: ReviewNoticeProps) {
    return (
        <SlideFrame>
            {medal && <span className={medalVariants({ tone })}>{medal}</span>}
            {eyebrow && (
                <div className="flex flex-col gap-5">
                    <SlideKicker>{eyebrow}</SlideKicker>
                    <SlideRule className="w-40" />
                </div>
            )}
            <h1 className="font-quote text-foreground text-4xl font-medium leading-tight">
                {title}
            </h1>
            <p className="font-quote text-muted-foreground max-w-75 text-lg italic leading-relaxed">
                {lead}
            </p>
            {children}
            {actions && (
                <div className="mt-3 flex w-full flex-col gap-2.5">
                    {actions}
                </div>
            )}
        </SlideFrame>
    );
}
