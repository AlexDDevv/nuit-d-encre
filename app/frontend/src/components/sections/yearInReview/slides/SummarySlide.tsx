import { Link } from "react-router-dom";
import {
    isReviewYearOpen,
    summaryFigures,
    voice,
    yearInReviewPath,
} from "@/lib/yearInReview";
import { authorFullName } from "@/lib/utils";
import { SlideProps } from "@/types/types";
import ShareActions from "../ShareActions";
import { SlideFrame } from "../SlideParts";

/** Récapitulatif de l'année et partage. */
export function SummarySlide({ review, subject }: SlideProps) {
    const figures = summaryFigures(review);
    const [category] = review.topCategories;
    const [author] = review.topAuthors;
    const previousYear = review.year - 1;

    return (
        <SlideFrame
            kicker={voice(
                subject,
                `Votre année ${review.year}, en un regard`,
                `L'année ${review.year} de ${subject.userName}, en un regard`,
            )}
            className="justify-start gap-5 overflow-y-auto pt-20"
        >
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                {figures.map((figure) => (
                    <div key={figure.label} className="flex flex-col-reverse">
                        <dt className="text-muted-foreground text-sm">
                            {figure.label}
                        </dt>
                        <dd className="font-quote text-foreground text-4xl tabular-nums">
                            {figure.value.toLocaleString("fr-FR")}
                        </dd>
                    </div>
                ))}
            </dl>

            {(category || author) && (
                <dl className="border-hairline flex flex-col gap-3 border-t pt-4">
                    {category && (
                        <div>
                            <dt className="font-quote text-gold-muted italic">
                                Rayon de prédilection
                            </dt>
                            <dd className="font-quote text-foreground text-2xl">
                                {category.name}
                            </dd>
                        </div>
                    )}
                    {author && (
                        <div>
                            <dt className="font-quote text-gold-muted italic">
                                Plume la plus suivie
                            </dt>
                            <dd className="font-quote text-foreground text-2xl">
                                {authorFullName(author.author)}
                            </dd>
                        </div>
                    )}
                </dl>
            )}

            <ShareActions review={review} subject={subject} />

            {isReviewYearOpen(previousYear) && (
                <Link
                    to={yearInReviewPath(subject.id, previousYear)}
                    className="text-gold-muted font-quote self-start text-lg italic underline-offset-4 hover:underline"
                >
                    {voice(
                        subject,
                        `Revoir votre bilan ${previousYear}`,
                        `Voir son bilan ${previousYear}`,
                    )}
                </Link>
            )}
        </SlideFrame>
    );
}
