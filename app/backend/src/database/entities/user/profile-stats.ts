import { Field, Int, ObjectType } from "type-graphql";

/**
 * Compteurs du profil, calculés depuis les données elles-mêmes (et non depuis
 * le journal d'activité, purgé après 13 mois). Jamais stockés.
 */
@ObjectType()
export class ProfileStats {
    /** Livres créés dans le catalogue (hors imports). */
    @Field(() => Int)
    added!: number;

    /** Livres lus au moins une fois ; null si la bibliothèque est cachée au visiteur. */
    @Field(() => Int, { nullable: true })
    finished!: number | null;

    @Field(() => Int)
    reviews!: number;

    /** Fiches auteur créées. */
    @Field(() => Int)
    authors!: number;

    @Field(() => Int)
    recommendations!: number;
}
