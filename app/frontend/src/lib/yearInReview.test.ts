import { describe, expect, it } from "vitest";
import { YearBook, YearInReview } from "@/types/types";
import {
    archivedReviewYears,
    buildSlides,
    busiestMonth,
    featuredReviewYear,
    goalOutcome,
    isReviewYearOpen,
    latestReviewYear,
    ofReader,
    readsMostDays,
    shareInTen,
    summaryColumns,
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
    it("réduit une année sans lecture à un seul écran vide", () => {
        expect(buildSlides(empty)).toEqual(["empty"]);
    });

    it("saute le plus long quand l'année n'a qu'un livre, déjà montré", () => {
        const slides = buildSlides({
            ...full,
            booksRead: 1,
            lastBook: full.firstBook,
            longestBook: full.firstBook,
        });
        expect(slides).not.toContain("longest");
        expect(slides).not.toContain("firstLast");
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

// Risque : un défi annoncé « en cours » sur une année close, ou un pourcentage
// plafonné qui cache le dépassement.
describe("goalOutcome", () => {
    const december = new Date("2026-12-10T12:00:00Z");

    it("tient le défi dès l'objectif atteint et chiffre le dépassement", () => {
        expect(
            goalOutcome({ target: 30, booksRead: 34 }, 2026, december),
        ).toEqual({ state: "reached", percent: 113, gap: 4 });
        expect(
            goalOutcome({ target: 30, booksRead: 30 }, 2026, december),
        ).toEqual({ state: "reached", percent: 100, gap: 0 });
    });

    it("laisse le défi en cours tant que l'année n'est pas finie (heure de Paris)", () => {
        expect(
            goalOutcome({ target: 25, booksRead: 18 }, 2026, december),
        ).toEqual({ state: "running", percent: 72, gap: 7 });
        // 23 h 30 UTC le 31 décembre = 0 h 30 le 1er janvier à Paris.
        expect(
            goalOutcome(
                { target: 25, booksRead: 18 },
                2026,
                new Date("2026-12-31T23:30:00Z"),
            ).state,
        ).toBe("missed");
    });

    it("clôt le défi manqué d'une année passée", () => {
        expect(
            goalOutcome({ target: 25, booksRead: 18 }, 2025, december),
        ).toEqual({ state: "missed", percent: 72, gap: 7 });
    });
});

// Risque : « plus d'un jour sur deux » affirmé à tort (année en cours comptée
// en entier, année bissextile, fuseau).
describe("readsMostDays", () => {
    it("rapporte les jours de lecture aux jours écoulés de l'année en cours", () => {
        // 10 février à Paris : 41 jours écoulés.
        const now = new Date("2026-02-10T12:00:00Z");
        expect(readsMostDays(21, 2026, now)).toBe(true);
        expect(readsMostDays(20, 2026, now)).toBe(false);
    });

    it("compte toute l'année quand elle est close, 366 jours si bissextile", () => {
        const now = new Date("2029-06-01T12:00:00Z");
        expect(readsMostDays(183, 2027, now)).toBe(true);
        expect(readsMostDays(183, 2028, now)).toBe(false);
        expect(readsMostDays(184, 2028, now)).toBe(true);
    });
});

// Risque : « soit 0 sur 10 » ou « 10 sur 10 » affiché pour un rayon.
describe("shareInTen", () => {
    it("arrondit la part au dixième, sans 0 ni 10", () => {
        expect(shareInTen(14, 34)).toBe(4);
        expect(shareInTen(1, 34)).toBeNull();
        expect(shareInTen(33, 34)).toBeNull();
        expect(shareInTen(5, 5)).toBeNull();
    });
});

// Risque : une grille du récapitulatif (écran et image) avec une case orpheline.
describe("summaryColumns", () => {
    it("aligne les chiffres sans laisser de rangée boiteuse", () => {
        expect([1, 2, 3, 4, 5, 6].map(summaryColumns)).toEqual([
            1, 2, 3, 2, 3, 3,
        ]);
    });
});

// Risque : « de Élise » sur l'ouverture et l'image partagée d'un lecteur.
describe("ofReader", () => {
    it("élide devant une voyelle, accentuée ou non, pas devant une consonne", () => {
        expect(ofReader("Élise")).toBe("d'Élise");
        expect(ofReader("anna")).toBe("d'anna");
        expect(ofReader("Yves")).toBe("d'Yves");
        expect(ofReader("Camille")).toBe("de Camille");
    });
});

// Risque : un lien vers un bilan pas encore ouvert, ou antérieur à l'inscription.
describe("archivedReviewYears", () => {
    const june = new Date("2026-06-15T12:00:00Z");

    it("liste les bilans ouverts depuis l'année d'inscription, le plus récent d'abord", () => {
        expect(archivedReviewYears("2023-03-02T10:00:00Z", june)).toEqual([
            2025, 2024, 2023,
        ]);
    });

    it("ne propose rien à un lecteur inscrit après le dernier bilan ouvert", () => {
        expect(archivedReviewYears("2026-02-01T10:00:00Z", june)).toEqual([]);
    });

    it("se limite au dernier bilan sans date d'inscription", () => {
        expect(archivedReviewYears(undefined, june)).toEqual([2025]);
    });
});
