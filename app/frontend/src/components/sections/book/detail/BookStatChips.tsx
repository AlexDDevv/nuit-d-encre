import { pluralOf } from "@/lib/format";
import { ReactNode } from "react";
import { FaFire, FaQuoteLeft } from "react-icons/fa6";
import RatingStars from "@/components/sections/library/UI/RatingStars";
import { Book } from "@/types/types";

function StatChip({ children }: { children: ReactNode }) {
    return (
        <span className="border-border font-body bg-sunken/60 inline-flex items-center gap-2 rounded-full border-2 px-3.5 py-2 text-xs">
            {children}
        </span>
    );
}

/**
 * Jetons de statistiques du héro : note moyenne (étoiles), nombre de critiques
 * et de recommandations.
 */
export default function BookStatChips({ book }: { book: Book }) {
    const hasRating = book.averageRating != null && (book.reviewCount ?? 0) > 0;
    const reviewCount = book.reviewCount ?? 0;
    const recCount = book.recommendationCount ?? 0;

    return (
        <div className="flex flex-wrap items-center gap-3">
            <StatChip>
                {hasRating ? (
                    <>
                        <RatingStars
                            value={book.averageRating!}
                            readOnly
                            size="sm"
                        />
                        <span className="text-foreground font-body font-bold">
                            {book.averageRating!.toFixed(1).replace(".", ",")}
                        </span>
                        <span className="text-muted-foreground font-body text-xs">
                            / 5
                        </span>
                    </>
                ) : (
                    <span className="text-muted-foreground font-quote text-xs italic">
                        Pas encore noté
                    </span>
                )}
            </StatChip>

            <StatChip>
                <FaQuoteLeft
                    size={12}
                    className="text-primary/70"
                    aria-hidden="true"
                />
                <span className="text-foreground font-body font-bold">
                    {reviewCount}
                </span>
                <span className="text-muted-foreground font-body text-xs">
                    {pluralOf(reviewCount, "critique", "critiques")}
                </span>
            </StatChip>

            <StatChip>
                <FaFire size={13} className="text-ember" aria-hidden="true" />
                <span className="text-foreground font-body font-bold">
                    {recCount}
                </span>
                <span className="text-muted-foreground font-body text-xs">
                    {pluralOf(recCount, "recommandation", "recommandations")}
                </span>
            </StatChip>
        </div>
    );
}
