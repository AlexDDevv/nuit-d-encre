import { LessThan, LessThanOrEqual, Not } from "typeorm";
import { LibraryImport } from "../../database/entities/libraryImport/library-import";
import { Report } from "../../database/entities/moderation/report";
import { User } from "../../database/entities/user/user";
import { UserActions } from "../../database/entities/user/user-actions";
import { Roles } from "../../types/types";
import { appUrl } from "../account-email-service";
import { getMailSender } from "../mail/mail-service";
import { inactivityNoticeMessage } from "../mail/templates";
import { eraseUserAccount } from "./erasure-service";
import {
    activityCutoff,
    importCutoff,
    inactivityCandidatesBefore,
    inactivityStep,
    scheduledErasure,
} from "./retention-policy";
import { reportError } from "../monitoring/error-reporting";
import { logger } from "../../utils/logger";

/**
 * Comptes traités par passage : les préavis partent par Brevo, dont le quota
 * quotidien est partagé avec les emails de vérification et de mot de passe.
 */
const INACTIVE_BATCH = 50;

/** Supprime les actions du journal de plus de 13 mois. Renvoie leur nombre. */
export async function purgeOldActivity(now: Date): Promise<number> {
    const result = await UserActions.delete({
        createdAt: LessThan(activityCutoff(now)),
    });
    return result.affected ?? 0;
}

/**
 * Comptes absents depuis trois ans : préavis par email 30 jours avant, puis
 * effacement (`eraseUserAccount`, comme une suppression demandée). Sans
 * préavis envoyé, aucun effacement : un email en échec sera retenté au
 * passage suivant.
 */
export async function purgeInactiveAccounts(
    now: Date,
): Promise<{ notified: number; erased: number }> {
    const candidates = await User.find({
        where: {
            lastSeenAt: LessThanOrEqual(inactivityCandidatesBefore(now)),
            role: Not(Roles.Admin),
        },
        order: { lastSeenAt: "ASC" },
        take: INACTIVE_BATCH,
    });

    let notified = 0;
    let erased = 0;
    for (const user of candidates) {
        const step = inactivityStep(user, now);

        if (step === "notify") {
            try {
                await getMailSender().send(
                    inactivityNoticeMessage(
                        user.email,
                        user.userName,
                        `${appUrl()}/connexion`,
                        scheduledErasure(user, now),
                    ),
                );
            } catch (error) {
                logger.error(
                    { err: error, userId: user.id },
                    "Préavis d'inactivité non envoyé",
                );
                reportError(error);
                continue;
            }
            await User.update(user.id, { inactivityNoticeSentAt: now });
            notified += 1;
        } else if (step === "erase") {
            await eraseUserAccount(user.id);
            erased += 1;
        }
    }
    return { notified, erased };
}

/**
 * Supprime les signalements traités depuis plus de 13 mois (même durée que le
 * journal). Un signalement ouvert n'a pas de date de traitement : il reste.
 */
export async function purgeResolvedReports(now: Date): Promise<number> {
    const result = await Report.delete({
        resolvedAt: LessThan(activityCutoff(now)),
    });
    return result.affected ?? 0;
}

/** Supprime les imports terminés depuis plus de 30 jours, lignes comprises. */
export async function purgeFinishedImports(now: Date): Promise<number> {
    const result = await LibraryImport.delete({
        finishedAt: LessThan(importCutoff(now)),
    });
    return result.affected ?? 0;
}

/** Passage quotidien de la rétention RGPD (journal, signalements, imports, comptes inactifs). */
export async function runRetention(now = new Date()): Promise<void> {
    const actions = await purgeOldActivity(now);
    const reports = await purgeResolvedReports(now);
    const imports = await purgeFinishedImports(now);
    const { notified, erased } = await purgeInactiveAccounts(now);
    logger.info(
        { actions, reports, imports, notified, erased },
        "Rétention RGPD passée",
    );
}
