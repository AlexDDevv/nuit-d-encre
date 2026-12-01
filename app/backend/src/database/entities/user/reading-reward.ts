import { Field, Int, ObjectType } from "type-graphql";

/**
 * XP de régularité gagnée par une saisie du carnet (jour de lecture, série).
 * Renvoyée par les mutations de séance pour le retour à l'écran, jamais stockée.
 */
@ObjectType()
export class ReadingReward {
    /** XP accordée par cette saisie (0 si le jour était déjà compté ou trop ancien). */
    @Field(() => Int)
    xp!: number;

    /** Jours consécutifs de lecture jusqu'au jour saisi ; 0 sans XP du jour. */
    @Field(() => Int)
    streakDays!: number;
}
