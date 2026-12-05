import ProgressGauge from "@/components/UI/ProgressGauge";
import { goalRatio } from "@/lib/readingGoal";
import { busiestMonth, countOf, MONTH_NAMES, voice } from "@/lib/yearInReview";
import { cn } from "@/lib/utils";
import { SlideProps } from "@/types/types";
import { BigFigure, BookCaption, SlideCover, SlideFrame } from "../SlideParts";

/** Livres terminés, pages tournées, défi de l'année. */
export function BooksSlide({ review, subject }: SlideProps) {
    const { goal } = review;
    return (
        <SlideFrame
            kicker={voice(
                subject,
                `En ${review.year}, vous avez refermé`,
                `En ${review.year}, ${subject.userName} a refermé`,
            )}
        >
            <BigFigure
                value={review.booksRead}
                label={review.booksRead >= 2 ? "livres" : "livre"}
            />
            {review.pagesRead > 0 && (
                <p className="text-muted-foreground text-lg">
                    Soit{" "}
                    {countOf(
                        review.pagesRead,
                        "page tournée",
                        "pages tournées",
                    )}
                    .
                </p>
            )}
            {goal && (
                <div className="border-hairline mt-4 flex flex-col gap-3 border-t pt-5">
                    <p className="font-quote text-foreground text-xl">
                        {goal.booksRead >= goal.target
                            ? `Défi tenu : ${goal.booksRead} sur ${goal.target}.`
                            : `Défi : ${goal.booksRead} sur ${goal.target}.`}
                    </p>
                    <ProgressGauge
                        ratio={goalRatio(goal)}
                        label={`Défi de lecture ${review.year}`}
                        valueNow={goal.booksRead}
                        valueMax={goal.target}
                        compact
                    />
                </div>
            )}
        </SlideFrame>
    );
}

/** Douze dos de livres, un par mois, hauteur selon les lectures terminées. */
export function RhythmSlide({ review, subject }: SlideProps) {
    const max = Math.max(1, ...review.booksByMonth);
    const peak = busiestMonth(review.booksByMonth);
    return (
        <SlideFrame kicker="Mois après mois">
            <div
                className="flex h-56 items-end gap-1.5 sm:gap-2"
                role="img"
                aria-label={review.booksByMonth
                    .map(
                        (n, i) =>
                            `${MONTH_NAMES[i]} : ${countOf(n, "livre", "livres")}`,
                    )
                    .join(", ")}
            >
                {review.booksByMonth.map((count, i) => (
                    <div
                        key={MONTH_NAMES[i]}
                        className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                        <div
                            className={cn(
                                "w-full rounded-t-sm",
                                i === peak
                                    ? "bg-primary shadow-glow-gold-soft"
                                    : count > 0
                                      ? "bg-secondary"
                                      : "bg-muted/60",
                            )}
                            style={{
                                height:
                                    count > 0
                                        ? `${(count / max) * 100}%`
                                        : "4px",
                            }}
                        />
                        <span
                            className={cn(
                                "font-quote text-sm",
                                i === peak
                                    ? "text-primary"
                                    : "text-subtle-foreground",
                            )}
                            aria-hidden="true"
                        >
                            {MONTH_NAMES[i][0].toUpperCase()}
                        </span>
                    </div>
                ))}
            </div>
            {peak !== null && (
                <p className="font-quote text-foreground text-3xl leading-snug">
                    {voice(
                        subject,
                        `C'est en ${MONTH_NAMES[peak]} que vous avez le plus lu : ${countOf(review.booksByMonth[peak], "livre", "livres")}.`,
                        `C'est en ${MONTH_NAMES[peak]} que ${subject.userName} a le plus lu : ${countOf(review.booksByMonth[peak], "livre", "livres")}.`,
                    )}
                </p>
            )}
        </SlideFrame>
    );
}

/** Premier et dernier livre terminés de l'année. */
export function FirstLastSlide({ review }: SlideProps) {
    const { firstBook, lastBook } = review;
    if (!firstBook || !lastBook) return null;
    return (
        <SlideFrame kicker={`L'année ${review.year} s'est ouverte avec…`}>
            <div className="grid grid-cols-2 gap-5">
                <div className="flex flex-col gap-3">
                    <SlideCover book={firstBook} className="w-full" />
                    <BookCaption book={firstBook} />
                </div>
                <div className="mt-16 flex flex-col gap-3">
                    <p className="font-quote text-gold-muted text-xl italic">
                        …et refermée avec
                    </p>
                    <SlideCover book={lastBook} className="w-full" />
                    <BookCaption book={lastBook} />
                </div>
            </div>
        </SlideFrame>
    );
}

/** Jours de lecture notés au carnet et plus longue série. */
export function CarnetSlide({ review, subject }: SlideProps) {
    return (
        <SlideFrame
            kicker={voice(
                subject,
                "Votre carnet de lecture a gardé la trace de",
                `Le carnet de ${subject.userName} a gardé la trace de`,
            )}
        >
            <BigFigure
                value={review.readingDays}
                label={
                    review.readingDays >= 2
                        ? "jours de lecture"
                        : "jour de lecture"
                }
            />
            {review.longestStreak >= 2 && (
                <p className="text-muted-foreground text-lg">
                    Plus longue série :{" "}
                    {countOf(review.longestStreak, "jour", "jours")} d'affilée.
                </p>
            )}
        </SlideFrame>
    );
}
