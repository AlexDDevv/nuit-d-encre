import { countOf } from "@/lib/format";
import { LuHeart } from "react-icons/lu";
import RatingStars from "@/components/sections/library/UI/RatingStars";
import Passage from "@/components/sections/shared/Passage";
import SpoilerBlock from "@/components/sections/shared/spoiler/SpoilerBlock";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import { ofReader, shareInTen, voice } from "@/lib/yearInReview";
import { authorFullName, cn } from "@/lib/utils";
import { SlideProps } from "@/types/types";
import {
    BigFigure,
    BookCaption,
    SlideCover,
    SlideFrame,
    SlideNote,
    SlideRankRow,
    SlideRule,
    SlideSection,
    SlideStatement,
} from "../SlideParts";

const RANKS = ["I", "II", "III"];

/** Au-delà, la citation passe en petit corps, filet à gauche, sans guillemet. */
const QUOTE_LONG = 400;
const QUOTE_MEDIUM = 140;

/** Le rayon le plus fréquenté, puis le classement des trois premiers. */
export function GenresSlide({ review, subject }: SlideProps) {
    const [first] = review.topCategories;
    const share = shareInTen(first.count, review.booksRead);
    return (
        <SlideFrame
            kicker={voice(
                subject,
                "Le rayon que vous avez le plus fréquenté",
                `Le rayon que ${subject.userName} a le plus fréquenté`,
            )}
            className="gap-8"
        >
            <div>
                <BigFigure value={first.name} size="md" />
                <SlideNote className="mt-2.5">
                    {countOf(first.count, "livre", "livres")}
                    {share !== null && `, soit ${share} sur 10`}.
                </SlideNote>
            </div>
            {review.topCategories.length >= 2 && (
                <SlideSection>
                    <ol className="flex flex-col gap-3">
                        {review.topCategories.map((category, i) => (
                            <li
                                key={category.name}
                                className="flex flex-col gap-2"
                            >
                                <SlideRankRow
                                    className="items-baseline"
                                    marker={
                                        <span
                                            className="text-gold-muted w-7 font-mono text-xs"
                                            aria-hidden="true"
                                        >
                                            {RANKS[i]}
                                        </span>
                                    }
                                    name={category.name}
                                    count={countOf(
                                        category.count,
                                        "livre",
                                        "livres",
                                    )}
                                />
                                <div
                                    className="bg-muted ml-10 h-1 overflow-hidden rounded-full"
                                    aria-hidden="true"
                                >
                                    <div
                                        className={cn(
                                            "h-full rounded-full",
                                            i === 0
                                                ? "bg-primary"
                                                : "bg-gold-muted/70",
                                        )}
                                        style={{
                                            width: `${(category.count / first.count) * 100}%`,
                                        }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ol>
                </SlideSection>
            )}
        </SlideFrame>
    );
}

/** L'auteur le plus lu en monogramme, puis les deux suivants. */
export function AuthorsSlide({ review, subject }: SlideProps) {
    const [first, ...others] = review.topAuthors;
    const firstName = authorFullName(first.author);
    return (
        <SlideFrame
            kicker={voice(
                subject,
                "Les plumes qui vous ont tenu compagnie",
                `Les plumes qui ont tenu compagnie à ${subject.userName}`,
            )}
            className="gap-7"
        >
            <div className="flex flex-col items-center gap-3.5 text-center">
                <ReaderAvatar
                    userName={firstName}
                    className="size-28 text-5xl"
                />
                <SlideStatement size="xl">{firstName}</SlideStatement>
                <SlideNote className="-mt-2">
                    {countOf(first.count, "livre refermé", "livres refermés")}
                </SlideNote>
            </div>
            {others.length > 0 && (
                <SlideSection>
                    <ul className="flex flex-col gap-3">
                        {others.map(({ author, count }) => {
                            const name = authorFullName(author);
                            return (
                                <li key={author.id}>
                                    <SlideRankRow
                                        className="items-center gap-3.5"
                                        marker={
                                            <ReaderAvatar
                                                userName={name}
                                                className="size-11 text-lg"
                                            />
                                        }
                                        name={name}
                                        count={countOf(
                                            count,
                                            "livre",
                                            "livres",
                                        )}
                                    />
                                </li>
                            );
                        })}
                    </ul>
                </SlideSection>
            )}
        </SlideFrame>
    );
}

/** Le livre le plus long de l'année : le nombre de pages en vedette. */
export function LongestSlide({ review, subject }: SlideProps) {
    const book = review.longestBook;
    if (!book) return null;
    return (
        <SlideFrame
            kicker={voice(
                subject,
                "Votre plus long voyage",
                "Son plus long voyage",
            )}
            className="gap-5.5"
        >
            <div className="flex items-end gap-5">
                <SlideCover book={book} className="w-35 shrink-0" />
                <BigFigure
                    value={book.pageCount}
                    label="pages"
                    size="md"
                    className="pb-1.5"
                />
            </div>
            <BookCaption book={book} size="lg" />
            <SlideNote>
                Le plus épais des {review.booksRead} livres{" "}
                {voice(subject, "de votre année", "de son année")}.
            </SlideNote>
        </SlideFrame>
    );
}

/** La critique la mieux notée : le livre et ses étoiles, jamais le texte. */
export function FavoriteSlide({ review, subject }: SlideProps) {
    const favorite = review.favoriteReview;
    if (!favorite) return null;
    return (
        <SlideFrame
            kicker={voice(
                subject,
                "Votre coup de cœur de l'année",
                `Le coup de cœur ${ofReader(subject.userName)}`,
            )}
            className="gap-5.5 items-center text-center"
        >
            <SlideCover book={favorite.book} className="w-44" />
            <RatingStars
                value={favorite.rating}
                size="lg"
                readOnly
                className="gap-1.5"
            />
            <BookCaption book={favorite.book} size="lg" />
            {review.reviewsWritten >= 2 && (
                <SlideNote className="text-base">
                    La plus belle note parmi {voice(subject, "vos", "ses")}{" "}
                    {review.reviewsWritten} critiques.
                </SlideNote>
            )}
        </SlideFrame>
    );
}

/** La citation la plus aimée, floutée si elle dévoile l'intrigue. */
export function QuoteSlide({ review, subject }: SlideProps) {
    const quote = review.topQuote;
    if (!quote) return null;

    const long = quote.text.length > QUOTE_LONG;
    const text = long ? (
        <Passage className="text-foreground text-base leading-normal">
            {quote.text}
        </Passage>
    ) : (
        <blockquote
            className={cn(
                "font-quote text-foreground italic leading-snug",
                quote.text.length > QUOTE_MEDIUM ? "text-2xl" : "text-3xl",
            )}
        >
            {/* Interligne serré : le guillemet, posé bas sur sa ligne, reste
                dans sa boîte au lieu de déborder sur la première ligne. */}
            <span
                className="text-primary/50 block text-7xl leading-[0.75]"
                aria-hidden="true"
            >
                «
            </span>
            {quote.text}
        </blockquote>
    );

    return (
        <SlideFrame
            kicker={
                quote.likeCount > 0
                    ? voice(
                          subject,
                          "La citation que vos lecteurs ont préférée",
                          `La citation ${ofReader(subject.userName)} la plus aimée`,
                      )
                    : "La citation de l'année"
            }
            compact={long}
        >
            {/* Révéler la citation ne doit pas faire avancer le bilan. */}
            <figure className="flex flex-col gap-4" data-no-advance>
                {quote.hasSpoiler ? (
                    <SpoilerBlock
                        label="Révéler la citation"
                        notice="Cette citation dévoile un pan de l'intrigue."
                    >
                        {text}
                    </SpoilerBlock>
                ) : (
                    text
                )}
                <SlideRule className="w-30" />
                <figcaption>
                    <BookCaption
                        book={quote.book}
                        size="sm"
                        detail={
                            quote.page != null ? `p. ${quote.page}` : undefined
                        }
                    />
                </figcaption>
            </figure>
            {quote.likeCount > 0 && (
                <p className="text-muted-foreground flex items-center gap-2.5 text-sm">
                    <LuHeart
                        size={20}
                        className="text-ember fill-current"
                        aria-hidden="true"
                    />
                    <span>
                        <strong className="text-foreground">
                            {countOf(quote.likeCount, "lecteur", "lecteurs")}
                        </strong>{" "}
                        {quote.likeCount >= 2 ? "l'ont aimée" : "l'a aimée"}
                    </span>
                </p>
            )}
        </SlideFrame>
    );
}
