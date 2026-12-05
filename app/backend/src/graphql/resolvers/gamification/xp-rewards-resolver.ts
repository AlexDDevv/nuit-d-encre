import { Field, Int, ObjectType, Query, Resolver } from "type-graphql";
import { ActionXPMap } from "../../../utils/actionsXpMap";

@ObjectType()
export class XpReward {
    @Field()
    type!: string;

    @Field(() => Int)
    xp!: number;
}

/**
 * Barème d'XP par action (`ActionXPMap`), public : le front annonce une
 * récompense (bandeau de complétion, première liste publique) sans recopier
 * les montants. Les actions à montant variable (défi) ou nul sont omises.
 */
@Resolver()
export class XpRewardsResolver {
    @Query(() => [XpReward])
    xpRewards(): XpReward[] {
        return Object.entries(ActionXPMap)
            .filter(([, xp]) => xp > 0)
            .map(([type, xp]) => ({ type, xp }));
    }
}
