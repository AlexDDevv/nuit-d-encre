import { SlideKind, YearInReview, YearInReviewSubject } from "@/types/types";
import { parisDay } from "./readingSession";

/** Première année pour laquelle un bilan peut être demandé (miroir back). */
const FIRST_REVIEW_YEAR = 2000;

function parisYearMonth(now: Date): [number, number] {
    const [year, month] = parisDay(now).split("-").map(Number);
    return [year, month];
}

/**
 * Dernière année dont le bilan est ouvert : celle en cours à partir du 1er
 * décembre (heure de Paris), la précédente avant. Miroir de
 * `services/yearInReview/year-in-review-rules.ts`.
 */
export function latestReviewYear(now: Date = new Date()): number {
    const [year, month] = parisYearMonth(now);
    return month === 12 ? year : year - 1;
}

/** Bilan mis en avant sur le profil : décembre et janvier seulement. */
export function featuredReviewYear(now: Date = new Date()): number | null {
    const [year, month] = parisYearMonth(now);
    if (month === 12) return year;
    if (month === 1) return year - 1;
    return null;
}

export function isReviewYearOpen(
    year: number,
    now: Date = new Date(),
): boolean {
    return (
        Number.isInteger(year) &&
        year >= FIRST_REVIEW_YEAR &&
        year <= latestReviewYear(now)
    );
}

/** Lien partageable du bilan d'un lecteur. */
export function yearInReviewPath(userId: string, year: number): string {
    return `/profil/${userId}/bilan/${year}`;
}

/**
 * Diapositives du bilan, dans l'ordre du récit. Une diapositive dont la donnée
 * manque est sautée ; une année sans lecture se réduit à un écran vide.
 */
export function buildSlides(review: YearInReview): SlideKind[] {
    const hasBooks = review.booksRead > 0;
    if (!hasBooks && review.readingDays === 0) return ["opening", "empty"];

    const slides: (SlideKind | false)[] = [
        "opening",
        hasBooks && "books",
        hasBooks && "rhythm",
        review.booksRead >= 2 && "firstLast",
        review.readingDays > 0 && "carnet",
        review.topCategories.length > 0 && "genres",
        review.topAuthors.length > 0 && "authors",
        review.longestBook !== null && "longest",
        review.favoriteReview !== null && "favorite",
        review.topQuote !== null && "quote",
        "summary",
    ];
    return slides.filter((slide): slide is SlideKind => slide !== false);
}

/** Index (0 = janvier) du premier mois le plus fourni, null sans livre. */
export function busiestMonth(byMonth: readonly number[]): number | null {
    const max = Math.max(0, ...byMonth);
    return max > 0 ? byMonth.indexOf(max) : null;
}

export const MONTH_NAMES = [
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
] as const;

/** « 1 livre », « 3 livres » ; nombre formaté à la française. */
export function countOf(n: number, singular: string, plural: string): string {
    return `${n.toLocaleString("fr-FR")} ${n >= 2 ? plural : singular}`;
}

export type SummaryFigure = { value: number; label: string };

/**
 * Chiffres du récapitulatif (diapositive et image partagée), dans l'ordre du
 * récit, sans les zéros ; six au plus pour tenir dans la grille.
 */
export function summaryFigures(review: YearInReview): SummaryFigure[] {
    const figures: [number, string, string][] = [
        [review.booksRead, "livre lu", "livres lus"],
        [review.pagesRead, "page tournée", "pages tournées"],
        [review.readingDays, "jour de lecture", "jours de lecture"],
        [review.reviewsWritten, "critique", "critiques"],
        [review.quotesSaved, "citation", "citations"],
        [review.listsCreated, "liste", "listes"],
    ];
    return figures
        .filter(([value]) => value > 0)
        .map(([value, singular, plural]) => ({
            value,
            label: value >= 2 ? plural : singular,
        }));
}

/** Texte au vouvoiement pour soi, à la troisième personne pour un visiteur. */
export function voice(
    subject: Pick<YearInReviewSubject, "isOwner">,
    own: string,
    other: string,
): string {
    return subject.isOwner ? own : other;
}
