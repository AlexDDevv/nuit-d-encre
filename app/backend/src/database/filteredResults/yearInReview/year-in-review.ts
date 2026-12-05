import { Field, Int, ObjectType } from "type-graphql";
import { Author } from "../../entities/author/author";
import { Book } from "../../entities/book/book";
import { BookReview } from "../../entities/book/bookReview";
import { Quote } from "../../entities/book/quote";

/** Genre du bilan : libellé de catégorie et nombre de livres lus. */
@ObjectType()
export class YearCategoryCount {
    @Field()
    name!: string;

    @Field(() => Int)
    count!: number;
}

/** Auteur du bilan et nombre de ses livres lus dans l'année. */
@ObjectType()
export class YearAuthorCount {
    @Field(() => Author)
    author!: Author;

    @Field(() => Int)
    count!: number;
}

/** Défi de l'année : objectif et livres comptés. */
@ObjectType()
export class YearGoal {
    @Field(() => Int)
    target!: number;

    @Field(() => Int)
    booksRead!: number;
}

/**
 * Bilan d'une année de lecture, calculé à la lecture. Les livres lus sont ceux
 * dont la date de fin tombe dans l'année, quel que soit leur statut (règle du
 * défi). Jamais de note du carnet : seuls les jours de lecture servent.
 */
@ObjectType()
export class YearInReview {
    @Field(() => Int)
    year!: number;

    @Field(() => Int)
    booksRead!: number;

    /** Somme des nombres de pages connus des livres terminés. */
    @Field(() => Int)
    pagesRead!: number;

    /** Livres terminés par mois, janvier en premier (12 valeurs). */
    @Field(() => [Int])
    booksByMonth!: number[];

    @Field(() => Book, { nullable: true })
    firstBook!: Book | null;

    @Field(() => Book, { nullable: true })
    lastBook!: Book | null;

    @Field(() => Book, { nullable: true })
    longestBook!: Book | null;

    @Field(() => [YearCategoryCount])
    topCategories!: YearCategoryCount[];

    @Field(() => [YearAuthorCount])
    topAuthors!: YearAuthorCount[];

    /** Jours distincts avec une séance notée au carnet. */
    @Field(() => Int)
    readingDays!: number;

    /** Plus longue suite de jours de lecture consécutifs dans l'année. */
    @Field(() => Int)
    longestStreak!: number;

    @Field(() => YearGoal, { nullable: true })
    goal!: YearGoal | null;

    @Field(() => Int)
    reviewsWritten!: number;

    /** Critique de l'année la mieux notée (la plus récente à égalité). */
    @Field(() => BookReview, { nullable: true })
    favoriteReview!: BookReview | null;

    /** Citations relevées dans l'année et visibles du visiteur. */
    @Field(() => Int)
    quotesSaved!: number;

    /** La plus aimée de ces citations (la plus récente à égalité). */
    @Field(() => Quote, { nullable: true })
    topQuote!: Quote | null;

    /** Listes créées dans l'année et visibles du visiteur. */
    @Field(() => Int)
    listsCreated!: number;
}
