import { Authorized, Query, Resolver } from "type-graphql";
import { LessThanOrEqual } from "typeorm";
import { Title } from "../../../database/entities/gamification/title";
import { Roles } from "../../../types/types";
import { MAX_LEVEL } from "../../../services/grind/user-xp-service";

@Resolver(Title)
export class TitleResolver {
    @Authorized(Roles.Admin)
    @Query(() => [Title])
    async getTitles(): Promise<Title[]> {
        return Title.find({ order: { minLevel: "ASC" } });
    }

    /**
     * Paliers de la frise de progression (publics, comme le titre d'un
     * profil), du niveau 1 au niveau maximal.
     */
    @Query(() => [Title])
    async titleLadder(): Promise<Title[]> {
        return Title.find({
            where: { minLevel: LessThanOrEqual(MAX_LEVEL) },
            order: { minLevel: "ASC" },
        });
    }
}
