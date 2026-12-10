import { Book } from "../../database/entities/book/book";
import { BookList } from "../../database/entities/book/book-list";
import { BookReview } from "../../database/entities/book/bookReview";
import { Quote } from "../../database/entities/book/quote";
import { ReadingGoal } from "../../database/entities/gamification/reading-goal";
import { ReadingSession } from "../../database/entities/user/reading-session";
import { User } from "../../database/entities/user/user";
import { UserBook } from "../../database/entities/user/user-book";
import { YearInReview } from "../../database/filteredResults/yearInReview/year-in-review";
import {
    andWhereVisible,
    bookListVisibility,
    moderationVisibility,
    quoteVisibility,
} from "../../utils/visibility";
import { LIKE_COUNT_SQL } from "../quotes/like-count-sql";
import {
    booksByMonth,
    longestStreakInYear,
    topByCount,
} from "./year-in-review-rules";

/**
 * Bornes de l'année civile à l'heure de Paris, pour une colonne horodatée
 * (`timestamptz`, ou `timestamp` sans fuseau rempli par `now()` dans le
 * fuseau de la session, d'où la conversion).
 */
function parisYearSql(column: string, withTimeZone: boolean): string {
    const instant = withTimeZone
        ? column
        : `(${column} AT TIME ZONE current_setting('TimeZone'))`;
    return `${instant} >= (:yearStart::timestamp AT TIME ZONE 'Europe/Paris') AND ${instant} < (:nextYearStart::timestamp AT TIME ZONE 'Europe/Paris')`;
}

function yearParams(year: number) {
    return {
        dayStart: `${year}-01-01`,
        dayEnd: `${year}-12-31`,
        yearStart: `${year}-01-01 00:00:00`,
        nextYearStart: `${year + 1}-01-01 00:00:00`,
    };
}

function finishedInYear(ownerId: string, year: number): Promise<UserBook[]> {
    return UserBook.createQueryBuilder("userBook")
        .innerJoinAndSelect("userBook.book", "book")
        .leftJoinAndSelect("book.author", "author")
        .leftJoinAndSelect("book.category", "category")
        .where("userBook.userId = :ownerId", { ownerId })
        .andWhere("userBook.finishedAt BETWEEN :dayStart AND :dayEnd")
        .setParameters(yearParams(year))
        .orderBy("userBook.finishedAt", "ASC")
        .addOrderBy("book.title", "ASC")
        .addOrderBy("userBook.id", "ASC")
        .getMany();
}

/** Jours distincts (`YYYY-MM-DD`) avec une séance au carnet dans l'année. */
async function readingDaysInYear(
    ownerId: string,
    year: number,
): Promise<string[]> {
    const rows: { day: string }[] = await ReadingSession.createQueryBuilder(
        "session",
    )
        .select(`DISTINCT to_char(session.readOn, 'YYYY-MM-DD')`, "day")
        .innerJoin("session.userBook", "userBook")
        .where("userBook.userId = :ownerId", { ownerId })
        .andWhere("session.readOn BETWEEN :dayStart AND :dayEnd")
        .setParameters(yearParams(year))
        .getRawMany();
    return rows.map((row) => row.day);
}

/** Critiques de l'année, la mieux notée (puis la plus récente) en premier. */
function reviewsInYear(
    ownerId: string,
    year: number,
    viewer: User | null,
): Promise<BookReview[]> {
    const qb = BookReview.createQueryBuilder("review")
        .innerJoinAndSelect("review.book", "book")
        .leftJoinAndSelect("book.author", "author")
        .where("review.userId = :ownerId", { ownerId })
        .andWhere(parisYearSql("review.createdAt", false))
        .setParameters(yearParams(year));
    return andWhereVisible(qb, moderationVisibility(viewer, "review"))
        .orderBy("review.rating", "DESC")
        .addOrderBy("review.createdAt", "DESC")
        .addOrderBy("review.id", "ASC")
        .getMany();
}

/** Citations de l'année visibles du visiteur, la plus aimée en premier. */
function quotesInYear(
    ownerId: string,
    year: number,
    viewer: User | null,
): Promise<[Quote[], number]> {
    const qb = Quote.createQueryBuilder("quote")
        .innerJoinAndSelect("quote.book", "book")
        .leftJoinAndSelect("book.author", "author")
        .where("quote.userId = :ownerId", { ownerId })
        .andWhere(parisYearSql("quote.createdAt", true))
        .setParameters(yearParams(year));
    andWhereVisible(
        qb,
        quoteVisibility(viewer, "quote"),
        moderationVisibility(viewer, "quote"),
    );
    return (
        qb
            .orderBy(LIKE_COUNT_SQL, "DESC")
            .addOrderBy("quote.createdAt", "DESC")
            .addOrderBy("quote.id", "ASC")
            // `limit` (et non `take`) : jointure ManyToOne, et `getCount` l'ignore.
            .limit(1)
            .getManyAndCount()
    );
}

function listsCreatedInYear(
    ownerId: string,
    year: number,
    viewer: User | null,
): Promise<number> {
    const qb = BookList.createQueryBuilder("list")
        .where("list.userId = :ownerId", { ownerId })
        .andWhere(parisYearSql("list.createdAt", true))
        .setParameters(yearParams(year));
    return andWhereVisible(
        qb,
        bookListVisibility(viewer, "list"),
        moderationVisibility(viewer, "list"),
    ).getCount();
}

/** Livre le plus long (pages connues), le premier par titre à égalité. */
function longest(books: Book[]): Book | null {
    return books.reduce<Book | null>((best, book) => {
        if (book.pageCount <= 0) return best;
        if (!best || book.pageCount > best.pageCount) return book;
        return book.pageCount === best.pageCount &&
            book.title.localeCompare(best.title, "fr") < 0
            ? book
            : best;
    }, null);
}

/**
 * Bilan de l'année `year` du lecteur `ownerId`, vu par `viewer`. L'accès à la
 * bibliothèque est vérifié par l'appelant ; ici, les citations et les listes
 * sont encore filtrées selon le visiteur.
 */
export async function buildYearInReview(
    ownerId: string,
    year: number,
    viewer: User | null,
): Promise<YearInReview> {
    const [finished, readingDays, goal, reviews, [quotes, quotesSaved], lists] =
        await Promise.all([
            finishedInYear(ownerId, year),
            readingDaysInYear(ownerId, year),
            ReadingGoal.findOne({ where: { user: { id: ownerId }, year } }),
            reviewsInYear(ownerId, year, viewer),
            quotesInYear(ownerId, year, viewer),
            listsCreatedInYear(ownerId, year, viewer),
        ]);

    const books = finished.map((userBook) => userBook.book);

    return {
        year,
        booksRead: finished.length,
        pagesRead: books.reduce(
            (sum, book) => sum + Math.max(book.pageCount, 0),
            0,
        ),
        booksByMonth: booksByMonth(
            finished.map((userBook) => userBook.finishedAt as string),
        ),
        firstBook: books[0] ?? null,
        lastBook: books[books.length - 1] ?? null,
        longestBook: longest(books),
        topCategories: topByCount(
            books.filter((book) => book.category),
            (book) => book.category.id,
            (book) => book.category.name,
        ).map(({ item, count }) => ({ name: item.category.name, count })),
        topAuthors: topByCount(
            books.filter((book) => book.author),
            (book) => book.author.id,
            (book) => `${book.author.lastname} ${book.author.firstname}`,
        ).map(({ item, count }) => ({ author: item.author, count })),
        readingDays: readingDays.length,
        longestStreak: longestStreakInYear(readingDays, year),
        goal: goal ? { target: goal.target, booksRead: finished.length } : null,
        reviewsWritten: reviews.length,
        favoriteReview: reviews[0] ?? null,
        quotesSaved,
        topQuote: quotes[0] ?? null,
        listsCreated: lists,
    };
}
