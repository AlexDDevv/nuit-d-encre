import { Logger as TypeOrmLogger } from "typeorm";
import type { Logger } from "pino";

type Output = Pick<Logger, "debug" | "info" | "warn" | "error">;

/**
 * Journal de TypeORM redirigé vers Pino. En production, les paramètres des
 * requêtes (emails, textes saisis) ne sont jamais écrits : seulement le SQL
 * paramétré (`$1`, `$2`…). En dev, ils restent pour le débogage.
 */
export class PinoTypeOrmLogger implements TypeOrmLogger {
    constructor(
        private readonly out: Output,
        private readonly isProduction: boolean,
    ) {}

    private details(query: string, parameters?: unknown[]) {
        return this.isProduction || !parameters?.length
            ? { query }
            : { query, parameters };
    }

    // Une ligne par requête (dev uniquement : la prod ne journalise pas les
    // requêtes réussies), comme le journal d'origine de TypeORM.
    logQuery(query: string, parameters?: unknown[]): void {
        const { parameters: shown } = this.details(query, parameters) as {
            parameters?: unknown[];
        };
        this.out.debug(shown ? `${query} -- ${JSON.stringify(shown)}` : query);
    }

    logQueryError(
        error: string | Error,
        query: string,
        parameters?: unknown[],
    ): void {
        this.out.error(
            { err: error, ...this.details(query, parameters) },
            "Requête SQL en échec",
        );
    }

    logQuerySlow(time: number, query: string, parameters?: unknown[]): void {
        this.out.warn(
            { durationMs: time, ...this.details(query, parameters) },
            "Requête SQL lente",
        );
    }

    logSchemaBuild(message: string): void {
        this.out.info(message);
    }

    logMigration(message: string): void {
        this.out.info(message);
    }

    log(level: "log" | "info" | "warn", message: unknown): void {
        if (level === "warn") this.out.warn(String(message));
        else this.out.info(String(message));
    }
}
