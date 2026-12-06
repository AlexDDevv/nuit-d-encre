import { Link } from "react-router-dom";
import { LuBookPlus } from "react-icons/lu";
import MoonMedallion from "@/components/sections/shared/MoonMedallion";
import Button from "@/components/UI/Button/Button";
import {
    isReviewYearOpen,
    isYearUnderway,
    ofReader,
    reviewLinkLabel,
    voice,
    yearInReviewPath,
} from "@/lib/yearInReview";
import { SlideProps } from "@/types/types";
import ReviewNotice from "../ReviewNotice";
import { SlideFrame, SlideKicker, SlideRule } from "../SlideParts";

/** Ouverture : l'année, le lecteur s'il s'agit d'un autre, et comment avancer. */
export function OpeningSlide({ review, subject }: SlideProps) {
    return (
        <SlideFrame className="relative items-center gap-5 text-center">
            <MoonMedallion size={72} />
            <SlideKicker className="text-2xl">
                {voice(subject, "Votre année", "L'année de lecture")}
            </SlideKicker>
            <h1 className="font-quote digit-emboss fade-up text-9xl tabular-nums leading-none tracking-tight">
                {review.year}
            </h1>
            {!subject.isOwner && (
                <p className="font-quote text-foreground text-4xl italic">
                    {ofReader(subject.userName)}
                </p>
            )}
            <SlideRule className="w-50" />
            {subject.isOwner && (
                <p className="font-quote text-muted-foreground max-w-70 text-lg italic">
                    Douze mois de veillées, rejoués page après page.
                </p>
            )}
            <p className="touch:block text-xxs tracking-spaced text-subtle-foreground absolute inset-x-0 bottom-6 hidden font-mono uppercase">
                Touchez à droite pour avancer
            </p>
        </SlideFrame>
    );
}

/** Lien vers le bilan de l'année précédente, s'il est ouvert. */
export function PreviousReviewLink({ review, subject }: SlideProps) {
    const previousYear = review.year - 1;
    if (!isReviewYearOpen(previousYear)) return null;
    return (
        <Link
            to={yearInReviewPath(subject.id, previousYear)}
            className="font-quote text-primary inline-flex min-h-11 items-center self-center text-lg italic underline underline-offset-4 hover:no-underline"
        >
            {reviewLinkLabel(subject, previousYear)}
        </Link>
    );
}

/** Année sans livre refermé ni séance au carnet : une seule diapositive. */
export function EmptySlide({ review, subject }: SlideProps) {
    const underway = isYearUnderway(review.year);
    return (
        <ReviewNotice
            eyebrow={voice(
                subject,
                `Votre année ${review.year}`,
                `L'année ${review.year} ${ofReader(subject.userName)}`,
            )}
            title="Des pages encore blanches"
            lead={voice(
                subject,
                `Aucun livre refermé cette année, aucune veillée au carnet.${underway ? " Il reste quelques soirs de décembre pour en ouvrir un." : ""}`,
                `${subject.userName} n'a refermé aucun livre cette année, ni tenu son carnet.`,
            )}
            actions={
                <>
                    {subject.isOwner && underway && (
                        <Button
                            to="/books/scribe"
                            variant="primary"
                            size="xl"
                            leftIcon={<LuBookPlus size={18} />}
                            fullWidth
                        >
                            Enregistrer un livre
                        </Button>
                    )}
                    <PreviousReviewLink review={review} subject={subject} />
                </>
            }
        />
    );
}
