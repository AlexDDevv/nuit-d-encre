import Cookies from "cookies";
import { User } from "../database/entities/user/user";
import { AppError } from "../middlewares/error-handler";
import { whoami } from "../services/auth-service";
import { Context } from "../types/types";
import { logger } from "./logger";

const SEEN_REFRESH_MS = 24 * 60 * 60 * 1000;

/**
 * Note la visite (au plus une écriture par jour) et annule un éventuel
 * préavis d'effacement pour inactivité. Un échec n'empêche pas la requête.
 */
async function recordVisit(user: User): Promise<void> {
    const now = new Date();
    const lastSeen = user.lastSeenAt?.getTime() ?? 0;
    if (now.getTime() - lastSeen < SEEN_REFRESH_MS) return;

    try {
        await User.update(user.id, {
            lastSeenAt: now,
            inactivityNoticeSentAt: null,
        });
        user.lastSeenAt = now;
        user.inactivityNoticeSentAt = null;
    } catch (error) {
        logger.warn({ err: error }, "Dernière visite non enregistrée");
    }
}

/**
 * Construit le `getUser` du contexte : lit le cookie de session au premier
 * appel et mémoïse le résultat pour toute la requête (authChecker, resolvers
 * et DataLoaders partagent la même résolution). Sans session valide : `null`.
 * Une session valide compte comme une visite (purge des comptes inactifs).
 */
export function createUserResolver(
    cookies: Cookies,
): () => Promise<User | null> {
    let userPromise: Promise<User | null> | undefined;
    return () => {
        if (!userPromise) {
            userPromise = whoami(cookies)
                .catch(() => null)
                .then((user) => {
                    // Sans attendre : l'écriture ne retarde pas la requête.
                    if (user) void recordVisit(user);
                    return user;
                });
        }
        return userPromise;
    };
}

/** Utilisateur courant, ou `null` pour un visiteur (queries publiques). */
export function getCurrentUser(context: Context): Promise<User | null> {
    return context.getUser();
}

/**
 * Utilisateur courant, ou 401. À utiliser dans tout resolver qui agit au nom
 * de l'utilisateur, y compris derrière `@Authorized()`.
 */
export async function requireUser(context: Context): Promise<User> {
    const user = await context.getUser();
    if (!user) {
        throw new AppError("Non authentifié", 401, "UnauthorizedError");
    }
    return user;
}
