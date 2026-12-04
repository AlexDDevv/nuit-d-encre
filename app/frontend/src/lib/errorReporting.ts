import type { PostHog } from "posthog-js";
import { withoutUrlQueries } from "@/lib/telemetryPrivacy";

const key = import.meta.env.VITE_POSTHOG_KEY;
const host = import.meta.env.VITE_POSTHOG_HOST || "https://eu.i.posthog.com";

let client: Promise<PostHog | null> | undefined;

/**
 * PostHog chargé au premier usage (hors du bundle initial), réduit au suivi
 * d'erreurs : ni capture automatique, ni pages vues, ni replay, ni cookie ni
 * stockage local, aucun script externe. Sans `VITE_POSTHOG_KEY` (dev), rien.
 */
function posthog(): Promise<PostHog | null> {
    client ??= import("posthog-js/no-external")
        .then(({ default: instance }) => {
            instance.init(key!, {
                api_host: host,
                persistence: "memory",
                person_profiles: "never",
                autocapture: false,
                capture_pageview: false,
                capture_pageleave: false,
                capture_exceptions: false,
                capture_performance: false,
                capture_heatmaps: false,
                capture_dead_clicks: false,
                rageclick: false,
                disable_session_recording: true,
                disable_surveys: true,
                disable_web_experiments: true,
                disable_external_dependency_loading: true,
                advanced_disable_flags: true,
                before_send: (event) =>
                    event && {
                        ...event,
                        properties: withoutUrlQueries(event.properties),
                    },
            });
            instance.register({
                source: "frontend",
                environment: import.meta.env.VITE_APP_ENV ?? "production",
            });
            return instance;
        })
        .catch(() => null);
    return client;
}

/** Remonte une erreur au suivi d'erreurs. Ne lève jamais. */
export function reportError(error: unknown): void {
    if (!key) return;
    void posthog().then((instance) => instance?.captureException(error));
}

/** Erreurs non interceptées : exceptions globales et promesses rejetées. */
export function startErrorReporting(): void {
    if (!key) return;
    window.addEventListener("error", (event) =>
        reportError(event.error ?? event.message),
    );
    window.addEventListener("unhandledrejection", (event) =>
        reportError(event.reason),
    );
}
