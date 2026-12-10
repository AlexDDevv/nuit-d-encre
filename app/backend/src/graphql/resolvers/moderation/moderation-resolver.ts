import {
    Arg,
    Authorized,
    Ctx,
    Int,
    Mutation,
    Query,
    Resolver,
} from "type-graphql";
import { dataSource } from "../../../database/config/datasource";
import { Report } from "../../../database/entities/moderation/report";
import {
    ModerationQueueResult,
    ModerationSummary,
} from "../../../database/filteredResults/moderation/moderation-queue-result";
import { User } from "../../../database/entities/user/user";
import { AppError } from "../../../middlewares/error-handler";
import {
    assertCanModerate,
    mostFrequentReason,
    neutralUserName,
} from "../../../services/moderation/moderation-rules";
import {
    fetchModerationQueue,
    fetchModerationSummary,
} from "../../../services/moderation/moderation-queue";
import {
    findModerationTarget,
    loadTarget,
} from "../../../services/moderation/report-target";
import {
    CATALOG_TARGET_TYPES,
    isReasonAllowed,
    ModerationSectionEnum,
    type ModerationAction,
    type ModerationSection,
    type ReportStatus,
} from "../../../types/moderation";
import { Context, Roles } from "../../../types/types";
import { requireUser } from "../../../utils/current-user";
import { clampPagination } from "../../../utils/pagination";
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
     * File de modération, une ligne par contenu signalé. Les signaleurs ne
     * sont nommés qu'à l'admin.
     */
    @Authorized(Roles.Admin, Roles.Moderator)
    @Query(() => ModerationQueueResult)
    async moderationQueue(
        @Arg("section", () => ModerationSectionEnum) section: ModerationSection,
        @Ctx() context: Context,
        @Arg("page", () => Int, { defaultValue: 1 }) page: number,
        @Arg("limit", () => Int, { defaultValue: 20 }) limit: number,
    ): Promise<ModerationQueueResult> {
        const staff = await requireStaff(context);
        const bounds = clampPagination(page, limit);
        return fetchModerationQueue(staff, section, bounds.page, bounds.limit);
    }

    /** Compteurs de la file : segments, pastille de l'onglet, tableau de bord. */
    @Authorized(Roles.Admin, Roles.Moderator)
    @Query(() => ModerationSummary)
    async moderationSummary(
        @Ctx() context: Context,
    ): Promise<ModerationSummary> {
        await requireStaff(context);
        return fetchModerationSummary();
    }

    /**
     * Tranche les signalements ouverts d'un contenu : masquer (contenu,
     * profil, pseudo en option), classer sans suite, ou marquer une fiche du
     * catalogue comme corrigée. Tous les signalements ouverts du contenu
     * prennent le statut de la décision. Un contenu supprimé depuis ne peut
     * qu'être classé : son auteur est alors celui retenu par le signalement.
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

        const target = await loadTarget(targetType, targetId);
        if (!target && action !== "DISMISS") {
            throw new AppError("Content not found", 404, "NotFoundError");
        }
        if (target) assertCanModerate(staff, target.owner);

        const open = await Report.find({
            where: { targetType, targetId, status: "OPEN" },
            relations: { targetOwner: true },
        });
        if (open.length === 0) throw badRequest("No open report");
        if (!target) assertCanModerate(staff, open[0].targetOwner ?? null);

        const reason =
            input.reason ?? mostFrequentReason(open.map((r) => r.reason));
        if (
            action === "HIDE" &&
            (!reason || !isReasonAllowed(targetType, reason))
        ) {
            throw badRequest("Reason not allowed for this content");
        }

        if (action === "HIDE" && target?.moderatedAt) {
            throw new AppError("Already hidden", 409, "ConflictError");
        }

        const now = new Date();
        await dataSource.transaction(async (manager) => {
            if (action === "HIDE") {
                await target?.setModeration?.(manager, {
                    moderatedAt: now,
                    moderationReason: reason,
                });
                if (input.resetUserName && target?.owner) {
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
