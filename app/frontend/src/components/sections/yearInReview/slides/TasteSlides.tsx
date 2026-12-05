import { HiddenPassage } from "@/components/sections/shared/spoiler/SpoilerText";
import Passage from "@/components/sections/shared/Passage";
import { countOf, voice } from "@/lib/yearInReview";
import { authorFullName } from "@/lib/utils";
import { SlideProps } from "@/types/types";
import { BigFigure, BookCaption, SlideCover, SlideFrame } from "../SlideParts";

/** Les trois rayons les plus fréquentés, en rubans proportionnels. */
export function GenresSlide({ review, subject }: SlideProps) {
    const [first] = review.topCategories;
    return (
        <SlideFrame
            kicker={voice(
                subject,
                "Vos rayons de prédilection",
                `Les rayons de prédilection de ${subject.userName}`,
            )}
        >
            <ul className="flex flex-col gap-5">
                {review.topCategories.map((category, i) => (
                    <li key={category.name} className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between gap-4">
                            <span
                                className={
                                    i === 0
                                        ? "font-quote text-foreground text-4xl leading-tight"
                                        : "font-quote text-secondary-foreground text-2xl"
                                }
                            >
                                {category.name}
                            </span>
                            <span className="text-muted-foreground shrink-0 text-sm tabular-nums">
                                {countOf(category.count, "livre", "livres")}
                            </span>
                        </div>
                        <div
                            className={
                                i === 0
                                    ? "bg-primary h-1.5 rounded-full"
                                    : "bg-secondary h-1 rounded-full"
                            }
                            style={{
                                width: `${(category.count / first.count) * 100}%`,
                            }}
                        />
                    </li>
                ))}
            </ul>
        </SlideFrame>
    );
}

/** L'auteur le plus lu, puis les deux suivants. */
export function AuthorsSlide({ review, subject }: SlideProps) {
    const [first, ...others] = review.topAuthors;
    return (
        <SlideFrame
            kicker={voice(
                subject,
                "La plume que vous avez le plus suivie",
                `La plume que ${subject.userName} a le plus suivie`,
            )}
        >
            <div>
                <p className="font-quote text-foreground text-5xl leading-tight">
                    {authorFullName(first.author)}
                </p>
                <p className="text-muted-foreground mt-2 text-lg">
                    {countOf(first.count, "livre lu", "livres lus")}
                </p>
            </div>
            {others.length > 0 && (
                <ul className="border-hairline flex flex-col gap-2 border-t pt-5">
                    {others.map(({ author, count }) => (
                        <li
                            key={author.id}
                            className="flex items-baseline justify-between gap-4"
                        >
                            <span className="font-quote text-secondary-foreground text-xl">
                                {authorFullName(author)}
                            </span>
                            <span className="text-muted-foreground text-sm tabular-nums">
                                {countOf(count, "livre", "livres")}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </SlideFrame>
    );
}

/** Le livre le plus long de l'année. */
export function LongestSlide({ review }: SlideProps) {
    const book = review.longestBook;
    if (!book) return null;
    return (
        <SlideFrame kicker="Le plus long voyage">
            <div className="flex items-end gap-6">
                <SlideCover book={book} className="w-32 shrink-0 sm:w-36" />
                <BigFigure value={book.pageCount} label="pages" />
            </div>
            <BookCaption book={book} />
        </SlideFrame>
    );
}

/** La critique la mieux notée de l'année. */
export function FavoriteSlide({ review, subject }: SlideProps) {
    const favorite = review.favoriteReview;
    if (!favorite) return null;
    return (
        <SlideFrame
            kicker={voice(subject, "Votre coup de cœur", "Son coup de cœur")}
            className="items-center text-center"
        >
            <SlideCover book={favorite.book} className="w-40 sm:w-44" />
            <p
                className="text-primary text-3xl tracking-widest"
                aria-label={`Noté ${favorite.rating} sur 5`}
            >
                {"★".repeat(favorite.rating)}
                <span className="text-muted/80">
                    {"★".repeat(5 - favorite.rating)}
                </span>
            </p>
            <BookCaption book={favorite.book} />
        </SlideFrame>
    );
}

/** La citation la plus aimée de l'année (floutée si elle dévoile l'intrigue). */
export function QuoteSlide({ review }: SlideProps) {
    const quote = review.topQuote;
    if (!quote) return null;
    return (
        <SlideFrame kicker="La citation de l'année">
            {/* Révéler un passage masqué ne doit pas faire avancer le bilan. */}
            <div data-no-advance>
                <Passage className="text-foreground pl-5 text-2xl leading-relaxed sm:text-3xl">
                    «&nbsp;
                    {quote.hasSpoiler ? (
                        <HiddenPassage value={quote.text} />
                    ) : (
                        quote.text
                    )}
                    &nbsp;»
                </Passage>
            </div>
            <p className="text-muted-foreground">
                <span className="font-quote text-gold-muted text-lg italic">
                    {quote.book.title}
                </span>
                {quote.page != null && <>, p. {quote.page}</>}
            </p>
            {quote.likeCount > 0 && (
                <p className="text-muted-foreground text-sm">
                    Aimée par {countOf(quote.likeCount, "lecteur", "lecteurs")}.
                </p>
            )}
        </SlideFrame>
    );
}
