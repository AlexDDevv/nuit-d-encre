import "dotenv/config";
import pino from "pino";

const env = process.env.NODE_ENV;
const isProduction = env === "production";
const isTest = env === "test";

/**
 * Logger unique du back (Pino).
 *
 * - Prod et préprod : une ligne JSON par log (`level`, `time`, `msg`, champs),
 *   lisible dans les logs CapRover et filtrable.
 * - Dev : texte coloré via pino-pretty (dépendance de dev uniquement).
 * - Tests : muet.
 *
 * Niveau ajustable par `LOG_LEVEL` (`debug`, `info`, `warn`, `error`…).
 * Une erreur se passe sous la clé `err` : `logger.error({ err }, "message")`.
 * Champs sensibles masqués par précaution ; ne jamais logger un email, un
 * mot de passe ou un jeton.
 */
export const logger = pino({
    level:
        process.env.LOG_LEVEL ??
        (isTest ? "silent" : isProduction ? "info" : "debug"),
    base: undefined,
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: { level: (label) => ({ level: label }) },
    redact: {
        paths: [
            "password",
            "*.password",
            "email",
            "*.email",
            "token",
            "*.token",
            "req.headers.cookie",
        ],
        censor: "[masqué]",
    },
    transport:
        isProduction || isTest
            ? undefined
            : {
                  target: "pino-pretty",
                  options: {
                      colorize: true,
                      translateTime: "SYS:HH:MM:ss",
                      // Module (typeorm, apollo) en préfixe plutôt qu'en ligne
                      // à part : une requête SQL tient sur une ligne.
                      messageFormat: "{if module}[{module}] {end}{msg}",
                      ignore: "module",
                  },
              },
});
