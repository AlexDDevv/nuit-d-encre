import { SlideKind, YearInReview, YearInReviewSubject } from "@/types/types";
import { parisDay } from "./readingSession";
import { authorFullName } from "./utils";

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
    if (!hasBooks && review.readingDays === 0) return ["empty"];

    const slides: (SlideKind | false)[] = [
        "opening",
        hasBooks && "books",
        hasBooks && "rhythm",
        review.booksRead >= 2 && "firstLast",
        review.readingDays > 0 && "carnet",
        review.topCategories.length > 0 && "genres",
        review.topAuthors.length > 0 && "authors",
        // Un seul livre : la diapositive des livres le montre déjà.
        review.booksRead >= 2 && review.longestBook !== null && "longest",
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
        [review.booksRead, "livre", "livres"],
        [review.readingDays, "jour", "jours"],
        // En dernier de sa rangée : le nombre le plus long a la marge pour lui.
        [review.pagesRead, "page", "pages"],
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

/** Colonnes de la grille du récapitulatif : pas de rangée à moitié vide. */
export function summaryColumns(count: number): number {
    if (count === 4) return 2;
    return Math.min(count, 3);
}

/** L'année n'est pas finie (heure de Paris) : son bilan peut encore bouger. */
export function isYearUnderway(year: number, now: Date = new Date()): boolean {
    const [currentYear] = parisYearMonth(now);
    return year >= currentYear;
}

export type GoalOutcome = {
    /** Atteint (ou dépassé), encore en cours, ou manqué une fois l'année close. */
    state: "reached" | "running" | "missed";
    /** Pourcentage arrondi, non plafonné : un défi dépassé passe 100 %. */
    percent: number;
    /** Livres de plus (atteint) ou qui manquent (sinon). */
    gap: number;
};

/** Issue du défi de l'année du bilan, l'année en cours jugée à l'heure de Paris. */
export function goalOutcome(
    goal: { target: number; booksRead: number },
    year: number,
    now: Date = new Date(),
): GoalOutcome {
    const reached = goal.booksRead >= goal.target;
    return {
        state: reached
            ? "reached"
            : isYearUnderway(year, now)
              ? "running"
              : "missed",
        percent:
            goal.target > 0
                ? Math.round((goal.booksRead / goal.target) * 100)
                : 0,
        gap: Math.abs(goal.booksRead - goal.target),
    };
}

/**
 * Vrai si les séances couvrent plus d'un jour sur deux : de l'année entière
 * une fois close, des jours déjà écoulés (Paris) pour l'année en cours.
 */
export function readsMostDays(
    readingDays: number,
    year: number,
    now: Date = new Date(),
): boolean {
    const dayMs = 86_400_000;
    const start = Date.UTC(year, 0, 1);
    const today = parisDay(now);
    const elapsed = today.startsWith(`${year}-`)
        ? (Date.parse(today) - start) / dayMs + 1
        : (Date.UTC(year + 1, 0, 1) - start) / dayMs;
    return readingDays * 2 > elapsed;
}

/** Part d'un rayon en dixièmes (« 4 sur 10 »), null à 0 ou à 10. */
export function shareInTen(count: number, total: number): number | null {
    if (total <= 0) return null;
    const tenths = Math.round((count / total) * 10);
    return tenths >= 1 && tenths <= 9 ? tenths : null;
}

/** « d'Élise », « de Camille » : complément de nom avec élision. */
export function ofReader(userName: string): string {
    const initial = userName.normalize("NFD").charAt(0).toLowerCase();
    return "aeiouy".includes(initial) && initial !== ""
        ? `d'${userName}`
        : `de ${userName}`;
}

/**
 * Bilans ouverts d'un lecteur, du plus récent à celui de son année
 * d'inscription (le dernier seul si elle est inconnue).
 */
export function archivedReviewYears(
    createdAt: string | undefined,
    now: Date = new Date(),
): number[] {
    const latest = latestReviewYear(now);
    const joined = createdAt
        ? Math.max(new Date(createdAt).getFullYear(), FIRST_REVIEW_YEAR)
        : latest;
    const years: number[] = [];
    for (let year = latest; year >= joined; year--) years.push(year);
    return years;
}

/** Rayon et plume de prédilection (diapositive et image), absents s'ils manquent. */
export function summaryFavorites(
    review: YearInReview,
): { label: string; value: string }[] {
    const [category] = review.topCategories;
    const [author] = review.topAuthors;
    const rows: { label: string; value: string }[] = [];
    if (category)
        rows.push({ label: "Rayon de prédilection", value: category.name });
    if (author) {
        rows.push({
            label: "Plume de prédilection",
            value: authorFullName(author.author),
        });
    }
    return rows;
}

/** Libellé d'un lien vers le bilan d'une année, pour soi ou pour un autre. */
export function reviewLinkLabel(
    subject: Pick<YearInReviewSubject, "isOwner" | "userName">,
    year: number,
): string {
    return voice(
        subject,
        `Revoir votre bilan ${year}`,
        `Le bilan ${year} ${ofReader(subject.userName)}`,
    );
}
