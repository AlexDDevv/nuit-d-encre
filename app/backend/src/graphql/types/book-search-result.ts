import { BookFormatEnum } from "../../types/book";
import { Field, Float, ID, Int, ObjectType } from "type-graphql";

@ObjectType()
export class BookSearchResult {
    @Field(() => ID, { nullable: true })
    id?: string;

    @Field()
    title!: string;

    @Field({ nullable: true })
    author?: string;

    // ── Champs enrichis pour les résultats DB (cartes harmonisées avec
    // l'accueil) ; restent nuls pour les résultats externes. ──
    @Field(() => ID, { nullable: true })
    authorId?: string;

    // Nombre d'ouvrages de cet auteur déjà présents en BDD - alimente le signal
    // « auteur déjà dans la maison » sur la page d'import.
    @Field(() => Int, { nullable: true })
    authorBookCount?: number;

    @Field({ nullable: true })
    category?: string;

    @Field(() => BookFormatEnum, { nullable: true })
    format?: string | null;

    @Field(() => Float, { nullable: true })
    averageRating?: number;

    @Field(() => Int, { nullable: true })
    reviewCount?: number;

    @Field({ nullable: true })
    isInLibrary?: boolean;

    @Field({ nullable: true })
    isImported?: boolean;

    /** Fiche importée à compléter (`isImportedBookIncomplete`). */
    @Field({ nullable: true })
    isIncomplete?: boolean;

    @Field({ nullable: true })
    isbn13?: string;

    @Field(() => Int, { nullable: true })
    year?: number;

    @Field({ nullable: true })
    publisher?: string;

    @Field({ nullable: true })
    language?: string;

    @Field({ nullable: true })
    coverUrl?: string;

    @Field(() => Int, { nullable: true })
    pageCount?: number;

    @Field({ nullable: true })
    description?: string;

    /** Étiquettes de genre des catalogues (`guessCategory`) : non exposées. */
    subjects?: string[];

    @Field()
    isInDatabase!: boolean;

    @Field({ nullable: true })
    source?: string;

    /** Aperçu : catalogues qui connaissent ce livre, fusionnés dans la fiche. */
    @Field(() => [String], { nullable: true })
    sources?: string[];
}

/** Page de la recherche en base : 24 livres, « Voir plus » tant que `hasMore`. */
@ObjectType()
export class BookSearchPage {
    @Field(() => [BookSearchResult])
    results!: BookSearchResult[];

    @Field(() => Int)
    totalCount!: number;

    @Field()
    hasMore!: boolean;
}
