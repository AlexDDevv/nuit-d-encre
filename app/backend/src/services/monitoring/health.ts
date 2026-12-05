export type HealthReport = {
    statusCode: 200 | 503;
    body: { status: "ok" | "unavailable" };
};

const UNAVAILABLE: HealthReport = {
    statusCode: 503,
    body: { status: "unavailable" },
};

/**
 * État du back pour le health check : la base doit répondre au `ping` dans le
 * délai imparti. Réponse volontairement pauvre (route publique) : ni version,
 * ni détail de l'erreur.
 */
export async function checkHealth(
    ping: () => Promise<unknown>,
    timeoutMs = 2000,
): Promise<HealthReport> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(
            () => reject(new Error("Health check timeout")),
            timeoutMs,
        );
    });
    try {
        await Promise.race([ping(), timeout]);
        return { statusCode: 200, body: { status: "ok" } };
    } catch {
        return UNAVAILABLE;
    } finally {
        clearTimeout(timer);
    }
}
