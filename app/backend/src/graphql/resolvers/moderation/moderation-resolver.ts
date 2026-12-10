import { Arg, Authorized, Ctx, Mutation, Resolver } from "type-graphql";
import { dataSource } from "../../../database/config/datasource";
import { Report } from "../../../database/entities/moderation/report";
import { User } from "../../../database/entities/user/user";
import { AppError } from "../../../middlewares/error-handler";
import {
    assertCanModerate,
    mostFrequentReason,
    neutralUserName,
} from "../../../services/moderation/moderation-rules";
import { findModerationTarget } from "../../../services/moderation/report-target";
import {
    CATALOG_TARGET_TYPES,
    isReasonAllowed,
    type ModerationAction,
    type ReportStatus,
} from "../../../types/moderation";
import { Context, Roles } from "../../../types/types";
import { requireUser } from "../../../utils/current-user";
import { isStaff } from "../../../utils/visibility";
import {
    ModerationDecisionInput,
    ModerationTargetInput,
} from "../../inputs/update/moderation/moderation-decision-input";

const STATUS_BY_ACTION: Record<ModerationAction, ReportStatus> = {
    HIDE: "HIDDEN",
    DISMISS: "DISMISSED",
    RESOLVE: "RESOLVED",
};

const badRequest = (message: string) =>
    new AppError(message, 400, "BadRequestError");

/**
 * Session d'équipe (admin ou modérateur). Doublon volontaire de
 * `@Authorized` : la règle tient aussi quand la méthode est appelée seule.
 */
async function requireStaff(context: Context): Promise<User> {
    const user = await requireUser(context);
    if (!isStaff(user)) {
        throw new AppError("Moderation only", 403, "ForbiddenError");
    }
    return user;
}

@Resolver()
export class ModerationResolver {
    /**
     * Tranche les signalements ouverts d'un contenu : masquer (contenu,
     * profil, pseudo en option), classer sans suite, ou marquer une fiche du
     * catalogue comme corrigée. Tous les signalements ouverts du contenu
     * prennent le statut de la décision.
     */
    @Authorized(Roles.Admin, Roles.Moderator)
    @Mutation(() => Boolean)
    async moderateContent(
        @Arg("input") input: ModerationDecisionInput,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const staff = await requireStaff(context);
        const { targetType, targetId, action } = input;
        const isCatalog = CATALOG_TARGET_TYPES.includes(targetType);

        if (action === "HIDE" && isCatalog) {
            throw badRequest("Catalog entries are corrected, not hidden");
        }
        if (action === "RESOLVE" && !isCatalog) {
            throw badRequest("Only catalog entries can be resolved");
        }
        if (
            input.resetUserName &&
            (action !== "HIDE" || targetType !== "PROFILE")
        ) {
            throw badRequest("User name reset applies to a hidden profile");
        }

        const target = await findModerationTarget(targetType, targetId);
        assertCanModerate(staff, target.owner);

        const open = await Report.find({
            where: { targetType, targetId, status: "OPEN" },
        });
        if (open.length === 0) throw badRequest("No open report");

        const reason =
            input.reason ?? mostFrequentReason(open.map((r) => r.reason));
        if (
            action === "HIDE" &&
            (!reason || !isReasonAllowed(targetType, reason))
        ) {
            throw badRequest("Reason not allowed for this content");
        }

        if (action === "HIDE" && target.moderatedAt) {
            throw new AppError("Already hidden", 409, "ConflictError");
        }

        const now = new Date();
        await dataSource.transaction(async (manager) => {
            if (action === "HIDE") {
                await target.setModeration?.(manager, {
                    moderatedAt: now,
                    moderationReason: reason,
                });
                if (input.resetUserName && target.owner) {
                    await manager.update(
                        User,
                        { id: target.owner.id },
                        { userName: neutralUserName(target.owner.id) },
                    );
                }
            }
            await manager.update(
                Report,
                { targetType, targetId, status: "OPEN" },
                {
                    status: STATUS_BY_ACTION[action],
                    resolvedAt: now,
                    resolvedBy: staff,
                },
            );
        });
        return true;
    }

    /**
     * Lève un masquage. Les signalements gardent leur statut (historique) ; un
     * nouveau signalement repart en file.
     */
    @Authorized(Roles.Admin, Roles.Moderator)
    @Mutation(() => Boolean)
    async unhideContent(
        @Arg("input") input: ModerationTargetInput,
        @Ctx() context: Context,
    ): Promise<boolean> {
        const staff = await requireStaff(context);
        const target = await findModerationTarget(
            input.targetType,
            input.targetId,
        );
        assertCanModerate(staff, target.owner);
        if (!target.moderatedAt || !target.setModeration) {
            throw badRequest("Content is not hidden");
        }
        await dataSource.transaction((manager) =>
            target.setModeration!(manager, {
                moderatedAt: null,
                moderationReason: null,
            }),
        );
        return true;
    }
}
