import { Arg, Ctx, ID, Int, Query, Resolver } from "type-graphql";
import { User } from "../../../database/entities/user/user";
import { YearInReview } from "../../../database/filteredResults/yearInReview/year-in-review";
import { AppError } from "../../../middlewares/error-handler";
import { isReviewYearOpen } from "../../../services/yearInReview/year-in-review-rules";
import { buildYearInReview } from "../../../services/yearInReview/year-in-review-service";
import { Context } from "../../../types/types";
import { getCurrentUser } from "../../../utils/current-user";
import { canViewLibrary } from "../../../utils/visibility";

@Resolver()
export class YearInReviewResolver {
    /**
     * Bilan d'une année de lecture. Il révèle la bibliothèque : visible comme
     * elle (propriétaire, admin, ou tous si elle est partagée, visiteurs sans
     * compte compris : c'est le lien partagé). Ouvert à partir du 1er décembre.
     */
    @Query(() => YearInReview)
    async yearInReview(
        @Arg("userId", () => ID) userId: string,
        @Arg("year", () => Int) year: number,
        @Ctx() context: Context,
    ): Promise<YearInReview> {
        if (!isReviewYearOpen(year)) {
            throw new AppError(
                "Ce bilan n'est pas encore disponible",
                404,
                "NotFoundError",
            );
        }

        const [owner, viewer] = await Promise.all([
            User.findOne({
                where: { id: userId },
                select: { id: true, isLibraryPublic: true },
            }),
            getCurrentUser(context),
        ]);
        if (!owner) throw new AppError("User not found", 404, "NotFoundError");
        if (!canViewLibrary(viewer, owner)) {
            throw new AppError("Ce bilan est privé", 403, "ForbiddenError");
        }

        return buildYearInReview(owner.id, year, viewer);
    }
}
