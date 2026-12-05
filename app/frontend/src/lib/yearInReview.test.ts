import { describe, expect, it } from "vitest";
import { YearBook, YearInReview } from "@/types/types";
import {
    buildSlides,
    busiestMonth,
    featuredReviewYear,
    isReviewYearOpen,
    latestReviewYear,
} from "./yearInReview";

const book = (title: string, pageCount = 200): YearBook => ({
    id: title,
    title,
    pageCount,
    coverUrl: null,
    author: { id: "a", firstname: "Albert", lastname: "Camus" },
});

const empty: YearInReview = {
    year: 2026,
    booksRead: 0,
    pagesRead: 0,
    booksByMonth: Array(12).fill(0),
    firstBook: null,
    lastBook: null,
    longestBook: null,
    topCategories: [],
    topAuthors: [],
    readingDays: 0,
    longestStreak: 0,
    goal: null,
    reviewsWritten: 0,
    favoriteReview: null,
    quotesSaved: 0,
    topQuote: null,
    listsCreated: 0,
};

const full: YearInReview = {
    ...empty,
    booksRead: 4,
    pagesRead: 900,
    booksByMonth: [1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    firstBook: book("La Peste"),
    lastBook: book("Dune", 600),
    longestBook: book("Dune", 600),
    topCategories: [{ name: "Roman", count: 3 }],
    topAuthors: [
        {
            count: 2,
            author: { id: "a", firstname: "Albert", lastname: "Camus" },
        },
    ],
    readingDays: 30,
    longestStreak: 6,
    favoriteReview: { id: "r", rating: 5, book: book("La Peste") },
    topQuote: {
        id: "q",
        text: "Il faut imaginer Sisyphe heureux.",
        hasSpoiler: false,
        likeCount: 3,
        page: null,
        book: book("Le Mythe de Sisyphe"),
    },
    quotesSaved: 2,
};

// Risque : le front annonce ou met en avant un bilan que l'API refuse
// (miroir de year-in-review-rules.ts côté back, heure de Paris).
describe("disponibilité du bilan", () => {
    it("ouvre l'année en cours le 1er décembre à minuit, heure de Paris", () => {
        expect(latestReviewYear(new Date("2026-11-30T23:30:00Z"))).toBe(2026);
        expect(latestReviewYear(new Date("2026-11-30T22:30:00Z"))).toBe(2025);
        expect(isReviewYearOpen(2026, new Date("2026-12-05T12:00:00Z"))).toBe(
            true,
        );
        expect(isReviewYearOpen(2027, new Date("2026-12-05T12:00:00Z"))).toBe(
            false,
        );
        expect(isReviewYearOpen(1999, new Date("2026-12-05T12:00:00Z"))).toBe(
            false,
        );
    });

    it("met en avant l'année en décembre, la précédente en janvier, rien ensuite", () => {
        expect(featuredReviewYear(new Date("2026-12-05T12:00:00Z"))).toBe(2026);
        expect(featuredReviewYear(new Date("2027-01-31T12:00:00Z"))).toBe(2026);
        // 23 h 30 UTC le 31 janvier = 0 h 30 le 1er février à Paris.
        expect(featuredReviewYear(new Date("2027-01-31T23:30:00Z"))).toBeNull();
        expect(featuredReviewYear(new Date("2026-06-15T12:00:00Z"))).toBeNull();
    });
});

// Risque : une diapositive vide ou à zéro (« 0 jour de lecture ») s'affiche,
// ou le récapitulatif d'une année sans lecture.
describe("buildSlides", () => {
    it("réduit une année sans lecture à l'ouverture et à un écran vide", () => {
        expect(buildSlides(empty)).toEqual(["opening", "empty"]);
    });

    it("suit l'ordre du récit quand tout est renseigné", () => {
        expect(buildSlides(full)).toEqual([
            "opening",
            "books",
            "rhythm",
            "firstLast",
            "carnet",
            "genres",
            "authors",
            "longest",
            "favorite",
            "quote",
            "summary",
        ]);
    });

    it("saute les diapositives dont la donnée manque", () => {
        const slides = buildSlides({
            ...full,
            booksRead: 1,
            lastBook: full.firstBook,
            readingDays: 0,
            longestStreak: 0,
            longestBook: null,
            favoriteReview: null,
            topQuote: null,
        });
        expect(slides).toEqual([
            "opening",
            "books",
            "rhythm",
            "genres",
            "authors",
            "summary",
        ]);
    });

    it("garde le carnet sans livre terminé", () => {
        expect(
            buildSlides({ ...empty, readingDays: 3, longestStreak: 2 }),
        ).toEqual(["opening", "carnet", "summary"]);
    });
});

// Risque : un mois mis en avant alors qu'aucun livre n'a été terminé.
describe("busiestMonth", () => {
    it("renvoie le premier mois le plus fourni, ou null sans livre", () => {
        expect(busiestMonth([0, 2, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1])).toBe(1);
        expect(busiestMonth(Array(12).fill(0))).toBeNull();
    });
});
