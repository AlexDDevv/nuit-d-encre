import { Link, useLocation } from "react-router-dom";
import { LuLock } from "react-icons/lu";
import { NoticeRow } from "@/components/sections/shared/Notice";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { registerHref } from "@/lib/navigation";
import {
    ofReader,
    summaryColumns,
    summaryFavorites,
    summaryFigures,
    voice,
} from "@/lib/yearInReview";
import { cn } from "@/lib/utils";
import { SlideProps } from "@/types/types";
import ShareActions from "../ShareActions";
import { SlideFrame, SlideLabel, SlideStatement } from "../SlideParts";
import { PreviousReviewLink } from "./FrameSlides";

const COLUMNS = ["grid-cols-1", "grid-cols-2", "grid-cols-3"];

/** Récapitulatif de l'année (chiffres non nuls, rayon, plume) et partage. */
export function SummarySlide({ review, subject }: SlideProps) {
    const { user } = useAuthContext();
    const { pathname } = useLocation();
    const figures = summaryFigures(review);
    const columns = summaryColumns(figures.length);
    const favorites = summaryFavorites(review);

    return (
        <SlideFrame compact>
            <SlideStatement as="h2" className="font-medium">
                {voice(
                    subject,
                    `Votre année ${review.year} en un regard`,
                    `L'année ${review.year} ${ofReader(subject.userName)} en un regard`,
                )}
            </SlideStatement>

            <dl className={cn("grid gap-x-3.5", COLUMNS[columns - 1])}>
                {figures.map((figure) => (
                    <div
                        key={figure.label}
                        className="border-hairline flex flex-col-reverse gap-0.5 border-t border-dashed py-2.5"
                    >
                        <dt>
                            <SlideLabel>{figure.label}</SlideLabel>
                        </dt>
                        <dd
                            className={cn(
                                "font-quote text-foreground tabular-nums leading-none",
                                columns <= 2 ? "text-5xl" : "text-4xl",
                            )}
                        >
                            {figure.value.toLocaleString("fr-FR")}
                        </dd>
                    </div>
                ))}
            </dl>

            {favorites.length > 0 && (
                <div className="border-hairline border-y border-dashed">
                    {favorites.map(({ label, value }, i) => (
                        <NoticeRow
                            key={label}
                            label={label}
                            value={value}
                            last={i === favorites.length - 1}
                            tone="serif"
                        />
                    ))}
                </div>
            )}

            {subject.isOwner && !subject.isLibraryPublic && (
                <p className="border-info-border bg-info-subtle text-muted-foreground flex gap-2.5 rounded-xl border px-3 py-2.5 text-sm">
                    <LuLock
                        size={18}
                        className="text-info mt-px shrink-0"
                        aria-hidden="true"
                    />
                    Vos rayons sont privés : le lien ne s'ouvrira que pour vous.
                    L'image, elle, se partage partout.
                </p>
            )}

            <ShareActions review={review} subject={subject} />

            <PreviousReviewLink review={review} subject={subject} />

            {!user && (
                <p className="text-muted-foreground -mt-1.5 text-center text-sm">
                    Vous aussi, tenez vos rayons :{" "}
                    <Link
                        to={registerHref(pathname)}
                        className="text-primary font-bold underline underline-offset-4 hover:no-underline"
                    >
                        rejoindre Nuit d'Encre
                    </Link>
                </p>
            )}
        </SlideFrame>
    );
}
