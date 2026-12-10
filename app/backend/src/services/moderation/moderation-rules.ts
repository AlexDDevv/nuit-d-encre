import { User } from "../../database/entities/user/user";
import { AppError } from "../../middlewares/error-handler";
import { REPORT_REASONS, type ReportReason } from "../../types/moderation";
import { Roles } from "../../types/types";

/**
 * Un modérateur ne juge ni un contenu de l'admin ni le sien ; l'admin juge
 * tout. Le rôle d'équipe est vérifié avant (`requireStaff`).
 */
export function canModerate(staff: User, owner: User | null): boolean {
    if (staff.role === Roles.Admin || !owner) return true;
    return owner.id !== staff.id && owner.role !== Roles.Admin;
}

/** `canModerate`, en 403 pour une décision. */
export function assertCanModerate(staff: User, owner: User | null): void {
    if (!canModerate(staff, owner)) {
        throw new AppError(
            "Cannot moderate this content",
            403,
            "ForbiddenError",
        );
    }
}

/**
 * Motif le plus signalé ; à égalité, le premier dans l'ordre des motifs, pour
 * un résultat stable. Null sans signalement.
 */
export function mostFrequentReason(
    reasons: readonly ReportReason[],
): ReportReason | null {
    let best: ReportReason | null = null;
    let bestCount = 0;
    for (const reason of REPORT_REASONS) {
        const count = reasons.filter((r) => r === reason).length;
        if (count > bestCount) {
            best = reason;
            bestCount = count;
        }
    }
    return best;
}

/** Pseudo neutre posé à la place d'un pseudo injurieux. */
export function neutralUserName(userId: string): string {
    return `Lecteur-${userId.slice(0, 4)}`;
}
