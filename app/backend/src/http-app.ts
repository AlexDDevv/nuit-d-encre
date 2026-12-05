import { ApolloServer } from "@apollo/server";
import {
    expressMiddleware,
    ExpressContextFunctionArgument,
} from "@as-integrations/express5";
import cors from "cors";
import express, { ErrorRequestHandler, Express } from "express";
import { reportError } from "./services/monitoring/error-reporting";
import { checkHealth } from "./services/monitoring/health";
import { logger } from "./utils/logger";

type HttpAppOptions<TContext extends object> = {
    context: (args: ExpressContextFunctionArgument) => Promise<TContext>;
    /** Requête minimale vers la base, pour le health check. */
    ping: () => Promise<unknown>;
};

/**
 * Routes HTTP du back sur une app Express (Apollo déjà démarré) :
 *
 * - `/health` (HEALTHCHECK Docker) et `/api/health` (surveillance externe via
 *   nginx) : 200 si la base répond, 503 sinon, jamais mis en cache ;
 * - Apollo sur tout autre chemin (nginx transmet `/api` tel quel), avec le
 *   CORS et la limite de corps du serveur standalone d'Apollo qu'il remplace
 *   (50 Mo : images envoyées en data URI).
 */
export function mountRoutes<TContext extends object>(
    app: Express,
    server: ApolloServer<TContext>,
    { context, ping }: HttpAppOptions<TContext>,
): void {
    app.disable("x-powered-by");

    app.get(["/health", "/api/health"], async (_req, res) => {
        const report = await checkHealth(ping);
        res.status(report.statusCode).set("Cache-Control", "no-store");
        res.json(report.body);
    });

    app.use(
        cors(),
        express.json({ limit: "50mb" }),
        expressMiddleware(server, { context }),
    );

    app.use(handleHttpError);
}

/**
 * Erreur avant Apollo (JSON mal formé, corps trop gros) : réponse JSON
 * courte au lieu de la page d'Express avec la pile ; seules les erreurs
 * serveur sont journalisées comme telles et remontées.
 */
// Quatre paramètres obligatoires : c'est ainsi qu'Express reconnaît un
// gestionnaire d'erreurs.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const handleHttpError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status: number = error?.status ?? error?.statusCode ?? 500;
    if (status >= 500) {
        logger.error({ err: error }, "Erreur HTTP");
        reportError(error);
    } else {
        logger.warn({ status, type: error?.type }, "Requête HTTP refusée");
    }
    res.status(status).json({
        errors: [
            {
                message:
                    status === 413
                        ? "Requête trop volumineuse"
                        : status >= 500
                          ? "Erreur interne du serveur"
                          : "Requête invalide",
            },
        ],
    });
};
