import { PostHog } from "posthog-node";
import { logger } from "../../utils/logger";

const DEFAULT_HOST = "https://eu.i.posthog.com";

let client: PostHog | null | undefined;
const environment = hostOf(process.env.APP_URL);

/**
 * Client PostHog créé au premier usage, absent sans `POSTHOG_KEY` (dev, tests) :
 * la remontée devient alors un simple no-op.
 */
function posthog(): PostHog | null {
    if (client !== undefined) return client;
    const key = process.env.POSTHOG_KEY;
    client = key
        ? new PostHog(key, {
              host: process.env.POSTHOG_HOST || DEFAULT_HOST,
          })
        : null;
    return client;
}

/** Hôte de `APP_URL` : distingue la prod de la préprod dans PostHog. */
function hostOf(url: string | undefined): string | undefined {
    try {
        return url ? new URL(url).host : undefined;
    } catch {
        return undefined;
    }
}

/**
 * Remonte une erreur serveur au suivi d'erreurs PostHog (région UE). Aucune
 * donnée personnelle : ni id ni email du lecteur, événement sans profil.
 * Ne lève jamais : un échec du suivi ne doit pas casser la requête.
 */
export function reportError(error: unknown): void {
    try {
        posthog()?.captureException(error, {
            properties: {
                $process_person_profile: false,
                source: "backend",
                environment,
            },
        });
    } catch (failure) {
        logger.warn({ err: failure }, "Suivi d'erreurs indisponible");
    }
}

/** Envoie les erreurs en attente avant l'arrêt du processus. */
export async function flushErrorReporting(): Promise<void> {
    await client?.shutdown();
}
