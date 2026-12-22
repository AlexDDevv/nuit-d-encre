import { booksWord } from "@/lib/readingGoal";
import { countOf } from "@/lib/format";
import { LuCheck } from "react-icons/lu";
import Pill from "@/components/UI/Pill";
import ProgressGauge from "@/components/UI/ProgressGauge";
import { goalRatio } from "@/lib/readingGoal";
import {
    busiestMonth,
    goalOutcome,
    MONTH_NAMES,
    ofReader,
    readsMostDays,
    voice,
} from "@/lib/yearInReview";
import { cn } from "@/lib/utils";
import { SlideProps } from "@/types/types";
import {
    BigFigure,
    BookCaption,
    Highlight,
    SlideCount,
    SlideCover,
    SlideFrame,
    SlideNote,
    SlideSection,
    SlideStatement,
} from "../SlideParts";

/** Au-delà, la série ne se dessine plus jour par jour (trop de rangées). */
const STREAK_SQUARES_MAX = 42;

/** Défi de l'année : pastille, pourcentage, phrase et jauge. */
function GoalSection({ review, subject }: SlideProps) {
    const { goal } = review;
    if (!goal) return null;
    const { state, percent, gap } = goalOutcome(goal, review.year);
    const tally = `${goal.booksRead} sur ${goal.target}`;
    const sentence = {
        reached:
            gap > 0
                ? `${tally} : ${voice(subject, "vous l'avez", `${subject.userName} l'a`)} dépassé de ${countOf(gap, "livre", "livres")}.`
                : `${tally} : défi tenu.`,
        running: `${tally} : encore ${countOf(gap, "livre", "livres")} d'ici le 31 décembre.`,
        missed: `Défi : ${tally}.`,
    }[state];

    return (
        <SlideSection>
            <div className="flex items-center justify-between gap-3">
                {state === "reached" && (
                    <Pill tone="gold">
                        <LuCheck size={12} aria-hidden="true" />
                        Défi tenu
                    </Pill>
                )}
                {state === "running" && <Pill tone="muted">Défi en cours</Pill>}
                <SlideCount>{percent} %</SlideCount>
            </div>
            <SlideStatement size="md">{sentence}</SlideStatement>
            <ProgressGauge
                ratio={goalRatio(goal)}
                label={`Défi de lecture ${review.year}`}
                valueNow={goal.booksRead}
                valueMax={goal.target}
                compact
            />
        </SlideSection>
    );
}

/** Livres terminés, pages tournées, défi de l'année. */
export function BooksSlide({ review, subject }: SlideProps) {
    const single = review.booksRead === 1 ? review.firstBook : null;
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
                label={booksWord(review.booksRead)}
            />
            {single ? (
                <>
                    <SlideSection className="flex-row items-center gap-4">
                        <SlideCover book={single} className="w-18 shrink-0" />
                        <BookCaption
                            book={single}
                            detail={
                                single.pageCount > 0
                                    ? countOf(single.pageCount, "page", "pages")
                                    : undefined
                            }
                        />
                    </SlideSection>
                    <SlideNote>
                        Un seul, mais il a tenu toute une saison.
                    </SlideNote>
                </>
            ) : (
                review.pagesRead > 0 && (
                    <SlideNote>
                        Soit{" "}
                        <strong className="text-foreground font-bold">
                            {countOf(review.pagesRead, "page", "pages")}
                        </strong>{" "}
                        {review.pagesRead >= 2 ? "tournées" : "tournée"}.
                    </SlideNote>
                )
            )}
            <GoalSection review={review} subject={subject} />
        </SlideFrame>
    );
}

/** Douze dos de livres, un par mois, hauteur selon les lectures terminées. */
export function RhythmSlide({ review, subject }: SlideProps) {
    const max = Math.max(1, ...review.booksByMonth);
    const peak = busiestMonth(review.booksByMonth);
    return (
        <SlideFrame kicker="Mois après mois" className="gap-7">
            <div
                className="h-65 flex items-end gap-1.5 sm:gap-2"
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
                        className="flex flex-1 flex-col items-center gap-2"
                        aria-hidden="true"
                    >
                        <div className="h-50 flex w-full flex-col items-center justify-end gap-2">
                            <span
                                className={cn(
                                    "font-mono text-xs",
                                    i === peak
                                        ? "text-primary"
                                        : "text-subtle-foreground",
                                )}
                            >
                                {count}
                            </span>
                            <div
                                className={cn(
                                    "w-full shrink-0 rounded-t-sm",
                                    i === peak
                                        ? "bg-primary shadow-glow-gold-soft"
                                        : count > 0
                                          ? "bg-gold-muted/70"
                                          : "bg-muted h-1",
                                )}
                                style={
                                    count > 0
                                        ? { height: `${(count / max) * 100}%` }
                                        : undefined
                                }
                            />
                        </div>
                        <span
                            className={cn(
                                "font-quote text-base",
                                i === peak
                                    ? "text-primary"
                                    : "text-subtle-foreground",
                            )}
                        >
                            {MONTH_NAMES[i][0].toUpperCase()}
                        </span>
                    </div>
                ))}
            </div>
            {peak !== null && (
                <SlideStatement>
                    C'est en <Highlight>{MONTH_NAMES[peak]}</Highlight>{" "}
                    {voice(
                        subject,
                        "que vous avez",
                        `que ${subject.userName} a`,
                    )}{" "}
                    le plus lu :{" "}
                    {countOf(review.booksByMonth[peak], "livre", "livres")}.
                </SlideStatement>
            )}
        </SlideFrame>
    );
}

/** Premier et dernier livre terminés de l'année. */
export function FirstLastSlide({ review, subject }: SlideProps) {
    const { firstBook, lastBook } = review;
    if (!firstBook || !lastBook) return null;
    return (
        <SlideFrame
            kicker={voice(
                subject,
                "Votre année s'est ouverte avec…",
                `L'année ${ofReader(subject.userName)} s'est ouverte avec…`,
            )}
            className="gap-5"
        >
            <div className="grid grid-cols-2 gap-5">
                <div className="flex flex-col gap-3">
                    <SlideCover book={firstBook} className="w-full" />
                    <BookCaption book={firstBook} size="sm" />
                </div>
                <div className="mt-6 flex flex-col gap-3">
                    <p className="font-quote text-gold-muted text-lg italic">
                        …et refermée avec
                    </p>
                    <SlideCover book={lastBook} className="w-full" />
                    <BookCaption book={lastBook} size="sm" />
                </div>
            </div>
        </SlideFrame>
    );
}

/** Jours de séance au carnet (jamais le texte des notes) et plus longue série. */
export function CarnetSlide({ review, subject }: SlideProps) {
    const streak = review.longestStreak;
    return (
        <SlideFrame
            kicker={voice(
                subject,
                "Votre carnet a gardé trace de",
                `Le carnet ${ofReader(subject.userName)} a gardé trace de`,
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
            {readsMostDays(review.readingDays, review.year) && (
                <SlideNote>
                    Plus d'un jour sur deux, la chandelle était allumée.
                </SlideNote>
            )}
            {streak >= 2 && (
                <SlideSection>
                    <SlideStatement size="md">
                        {voice(subject, "Votre", "Sa")} plus longue série :{" "}
                        <Highlight>
                            {countOf(streak, "jour", "jours")}
                        </Highlight>{" "}
                        d'affilée.
                    </SlideStatement>
                    {streak <= STREAK_SQUARES_MAX && (
                        <div
                            className="flex flex-wrap gap-1.5"
                            role="img"
                            aria-label={`${streak} jours consécutifs`}
                        >
                            {Array.from({ length: streak }, (_, day) => (
                                <span
                                    key={day}
                                    className="bg-primary shadow-glow-gold-soft size-4.5 rounded"
                                />
                            ))}
                        </div>
                    )}
                </SlideSection>
            )}
        </SlideFrame>
    );
}
