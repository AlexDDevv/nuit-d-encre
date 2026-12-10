import { Arg, Authorized, Ctx, Mutation, Resolver } from "type-graphql";
import { Report } from "../../../database/entities/moderation/report";
import { AppError } from "../../../middlewares/error-handler";
import { enforceRateLimit } from "../../../middlewares/rate-limiter";
import { findReportTarget } from "../../../services/moderation/report-target";
import { Context, isReasonAllowed } from "../../../types/types";
import { requireUser } from "../../../utils/current-user";
import { ReportContentInput } from "../../inputs/create/moderation/report-content-input";

/** Code PostgreSQL d'une violation de contrainte unique. */
const UNIQUE_VIOLATION = "23505";

@Resolver()
export class ReportResolver {
    /**
     * Signale un contenu visible du lecteur, autre que le sien. Un seul
     * signalement ouvert par lecteur et par contenu (CONFLICT sinon). Aucune
     * XP. Le budget est compté par compte, pas par IP.
     */
    @Authorized()
    @Mutation(() => Boolean)
    async reportContent(
        @Arg("input") input: ReportContentInput,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const user = await requireUser(context);
        enforceRateLimit("reportContent", user.id);

        if (!isReasonAllowed(input.targetType, input.reason)) {
            throw new AppError(
                "Reason not allowed for this content",
                400,
                "BadRequestError",
            );
        }
        const details = input.details?.trim() || null;
        if (input.reason === "OTHER" && !details) {
            throw new AppError(
                "Details required for this reason",
                400,
                "BadRequestError",
            );
        }

        const { owner } = await findReportTarget(
            input.targetType,
            input.targetId,
            user,
        );
        if (owner?.id === user.id) {
            throw new AppError(
                "Cannot report your own content",
                403,
                "ForbiddenError",
            );
        }

        const report = Object.assign(new Report(), {
            reporter: user,
            targetType: input.targetType,
            targetId: input.targetId,
            targetOwner: owner,
            reason: input.reason,
            details,
        });
        try {
            await report.save();
        } catch (error: unknown) {
            if ((error as { code?: string })?.code === UNIQUE_VIOLATION) {
                throw new AppError("Already reported", 409, "ConflictError");
            }
            throw error;
        }
        return true;
    }
}
