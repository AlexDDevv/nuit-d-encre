import { SummaryWithNoticeProps } from "@/types/types";
import { cn } from "@/lib/utils";
import SectionHairline from "./SectionHairline";

/**
 * Au-delà de cette longueur, le résumé dépasse la notice d'à côté et laisse une
 * colonne vide : il passe en pleine largeur, la notice dessous. Décidé sur la
 * longueur et non sur une mesure de hauteur, qui change avec la disposition.
 */
const LONG_SUMMARY_LENGTH = 700;

/** Résumé complet (cible de « Lire la suite ») et notice du livre. */
export default function SummaryWithNotice({
    summary,
    notice,
}: SummaryWithNoticeProps) {
    const wide = !summary || summary.length > LONG_SUMMARY_LENGTH;

    return (
        <div
            id="summary"
            className={cn(
                "grid scroll-mt-20 gap-8",
                !wide && "md:grid-cols-[1fr_0.78fr]",
            )}
        >
            {summary && (
                <section className="flex flex-col gap-4">
                    <SectionHairline label="Le résumé" />
                    <p className="text-foreground/88 font-quote text-lg leading-[1.72]">
                        {summary}
                    </p>
                </section>
            )}
            {notice(wide)}
        </div>
    );
}
