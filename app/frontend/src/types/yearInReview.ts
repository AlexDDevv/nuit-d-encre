/** Livre tel que le bilan le charge : de quoi afficher couverture et titre. */
export type YearBook = {
    id: string;
    title: string;
    coverUrl?: string | null;
    pageCount: number;
    author: { id: string; firstname: string; lastname: string } | null;
};

export type YearInReview = {
    year: number;
    booksRead: number;
    pagesRead: number;
    /** Livres terminés par mois, janvier en premier (12 valeurs). */
    booksByMonth: number[];
    firstBook: YearBook | null;
    lastBook: YearBook | null;
    longestBook: YearBook | null;
    topCategories: { name: string; count: number }[];
    topAuthors: {
        count: number;
        author: { id: string; firstname: string; lastname: string };
    }[];
    readingDays: number;
    longestStreak: number;
    goal: { target: number; booksRead: number } | null;
    reviewsWritten: number;
    favoriteReview: { id: string; rating: number; book: YearBook } | null;
    quotesSaved: number;
    topQuote: {
        id: string;
        text: string;
        hasSpoiler: boolean;
        likeCount: number;
        page: number | null;
        book: YearBook;
    } | null;
    listsCreated: number;
};

/** Diapositives du bilan, dans l'ordre du récit. */
export type SlideKind =
    | "opening"
    | "books"
    | "rhythm"
    | "firstLast"
    | "carnet"
    | "genres"
    | "authors"
    | "longest"
    | "favorite"
    | "quote"
    | "summary"
    | "empty";

/** Lecteur dont on raconte l'année, et point de vue du texte. */
export type YearInReviewSubject = {
    id: string;
    userName: string;
    avatar?: string | null;
    isLibraryPublic: boolean;
    /** Le visiteur regarde son propre bilan (vouvoiement) ou celui d'un autre. */
    isOwner: boolean;
};

export type SlideProps = {
    review: YearInReview;
    subject: YearInReviewSubject;
};
