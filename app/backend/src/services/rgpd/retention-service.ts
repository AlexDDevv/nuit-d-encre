import { LessThan, LessThanOrEqual, Not } from "typeorm";
import { User } from "../../database/entities/user/user";
import { UserActions } from "../../database/entities/user/user-actions";
import { Roles } from "../../types/types";
import { appUrl } from "../account-email-service";
import { getMailSender } from "../mail/mail-service";
import { inactivityNoticeMessage } from "../mail/templates";
import { eraseUserAccount } from "./erasure-service";
import {
    activityCutoff,
    inactivityCandidatesBefore,
    inactivityStep,
    scheduledErasure,
} from "./retention-policy";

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
        const step = inactivityStep(
            {
                role: user.role,
                lastSeenAt: user.lastSeenAt,
                inactivityNoticeSentAt: user.inactivityNoticeSentAt ?? null,
            },
            now,
        );

        if (step === "notify") {
            try {
                await getMailSender().send(
                    inactivityNoticeMessage(
                        user.email,
                        user.userName,
                        `${appUrl()}/connexion`,
                        scheduledErasure(
                            {
                                role: user.role,
                                lastSeenAt: user.lastSeenAt,
                                inactivityNoticeSentAt: null,
                            },
                            now,
                        ),
                    ),
                );
            } catch (error) {
                console.error(
                    `Préavis d'inactivité non envoyé (compte ${user.id}) :`,
                    error,
                );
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

/** Passage quotidien de la rétention RGPD (journal, comptes inactifs). */
export async function runRetention(now = new Date()): Promise<void> {
    const actions = await purgeOldActivity(now);
    const { notified, erased } = await purgeInactiveAccounts(now);
    console.log(
        `🧹 Rétention RGPD : ${actions} action(s) du journal supprimée(s), ` +
            `${notified} préavis envoyé(s), ${erased} compte(s) effacé(s)`,
    );
}
