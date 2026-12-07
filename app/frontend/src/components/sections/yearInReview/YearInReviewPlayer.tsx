import {
    ComponentType,
    MouseEvent,
    useCallback,
    useEffect,
    useState,
} from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { buildSlides } from "@/lib/yearInReview";
import { cn } from "@/lib/utils";
import { SlideKind, SlideProps } from "@/types/types";
import { EmptySlide, OpeningSlide } from "./slides/FrameSlides";
import {
    BooksSlide,
    CarnetSlide,
    FirstLastSlide,
    RhythmSlide,
} from "./slides/ReadingSlides";
import { SummarySlide } from "./slides/SummarySlide";
import {
    AuthorsSlide,
    FavoriteSlide,
    GenresSlide,
    LongestSlide,
    QuoteSlide,
} from "./slides/TasteSlides";
import YearInReviewShell from "./YearInReviewShell";

const SLIDES: Record<SlideKind, ComponentType<SlideProps>> = {
    opening: OpeningSlide,
    books: BooksSlide,
    rhythm: RhythmSlide,
    firstLast: FirstLastSlide,
    carnet: CarnetSlide,
    genres: GenresSlide,
    authors: AuthorsSlide,
    longest: LongestSlide,
    favorite: FavoriteSlide,
    quote: QuoteSlide,
    summary: SummarySlide,
    empty: EmptySlide,
};

/** Ce qui se clique dans une diapositive ne la fait pas avancer. */
const INTERACTIVE = "a, button, input, [data-no-advance]";

const sideButton =
    "border-border bg-card/80 text-foreground hover:border-primary/55 focus-visible:shadow-focus-halo hidden size-12 shrink-0 items-center justify-center rounded-full border transition-colors disabled:invisible md:flex";

/** Touche du clavier dans l'indice de navigation. */
function Key({ children }: { children: string }) {
    return (
        <kbd className="border-border text-muted-foreground rounded border px-1.5">
            {children}
        </kbd>
    );
}

/**
 * Lecteur plein écran du bilan : une diapositive à la fois. Moitié gauche ou
 * flèche gauche : précédente ; moitié droite ou flèche droite : suivante. Pas
 * de défilement automatique : chacun lit à son rythme.
 */
export default function YearInReviewPlayer({
    review,
    subject,
    onClose,
}: SlideProps & { onClose: () => void }) {
    const slides = buildSlides(review);
    const [index, setIndex] = useState(0);
    const last = slides.length - 1;

    const go = useCallback(
        (delta: number) =>
            setIndex((i) => Math.min(Math.max(i + delta, 0), last)),
        [last],
    );

    // Couvertures chargées dès l'ouverture : prêtes quand leur diapositive
    // arrive, au lieu d'apparaître en retard.
    useEffect(() => {
        const books = [
            review.firstBook,
            review.lastBook,
            review.longestBook,
            review.favoriteReview?.book,
        ];
        for (const book of books) {
            if (book?.coverUrl) new Image().src = book.coverUrl;
        }
    }, [review]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "ArrowRight") go(1);
            else if (event.key === "ArrowLeft") go(-1);
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [go]);

    const onStageClick = (event: MouseEvent<HTMLDivElement>) => {
        if ((event.target as HTMLElement).closest(INTERACTIVE)) return;
        const rect = event.currentTarget.getBoundingClientRect();
        go(event.clientX - rect.left < rect.width / 2 ? -1 : 1);
    };

    const kind = slides[index];
    const Slide = SLIDES[kind];
    const eyebrow =
        kind === "opening"
            ? "Bilan de lecture"
            : `Bilan ${review.year}${subject.isOwner ? "" : ` · ${subject.userName}`}`;

    return (
        <MotionConfig reducedMotion="user">
            <YearInReviewShell
                label={`Bilan de lecture ${review.year}`}
                eyebrow={eyebrow}
                onClose={onClose}
                before={
                    <button
                        type="button"
                        className={sideButton}
                        onClick={() => go(-1)}
                        disabled={index === 0}
                        aria-label="Diapositive précédente"
                    >
                        <LuChevronLeft size={22} />
                    </button>
                }
                after={
                    <button
                        type="button"
                        className={cn(sideButton, "border-primary/55")}
                        onClick={() => go(1)}
                        disabled={index === last}
                        aria-label="Diapositive suivante"
                    >
                        <LuChevronRight size={22} />
                    </button>
                }
            >
                {slides.length > 1 && (
                    <div
                        className="absolute inset-x-5 top-3.5 z-10 flex gap-1"
                        aria-hidden="true"
                    >
                        {slides.map((slide, i) => (
                            <span
                                key={slide}
                                className={cn(
                                    "h-0.75 flex-1 rounded-full transition-colors duration-300",
                                    i <= index ? "bg-primary" : "bg-primary/20",
                                )}
                            />
                        ))}
                    </div>
                )}
                <p className="sr-only" aria-live="polite">
                    Diapositive {index + 1} sur {slides.length}
                </p>

                {/* Toucher à gauche / à droite de la scène : raccourci des boutons
                    « Diapositive précédente / suivante » et des flèches du clavier. */}
                {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
                <div
                    className="relative h-full cursor-pointer select-none"
                    onClick={onStageClick}
                >
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={kind}
                            className="h-full"
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.28, ease: "easeOut" }}
                        >
                            <Slide review={review} subject={subject} />
                        </motion.div>
                    </AnimatePresence>
                </div>
                {index < last && (
                    <p
                        className="text-xxs tracking-caps text-subtle-foreground touch:hidden pointer-events-none absolute inset-x-5 bottom-5 hidden flex-col items-center gap-1.5 font-mono uppercase md:flex"
                        aria-hidden="true"
                    >
                        <span>
                            <Key>←</Key> <Key>→</Key> pour feuilleter
                        </span>
                        <span>
                            <Key>Échap</Key> pour fermer
                        </span>
                    </p>
                )}
            </YearInReviewShell>
        </MotionConfig>
    );
}
