/**
 * Retire paramètres et fragment de toute valeur qui est une URL http(s) :
 * les liens reçus par email portent un jeton en paramètre
 * (`/reinitialiser-mot-de-passe?token=…`), qui ne doit jamais quitter le site.
 */
export function withoutUrlQueries(
    properties: Record<string, unknown>,
): Record<string, unknown> {
    return Object.fromEntries(
        Object.entries(properties).map(([key, value]) => [
            key,
            typeof value === "string" ? stripQuery(value) : value,
        ]),
    );
}

function stripQuery(value: string): string {
    if (!/^https?:\/\//.test(value)) return value;
    try {
        const url = new URL(value);
        return `${url.origin}${url.pathname}`;
    } catch {
        return value;
    }
}
