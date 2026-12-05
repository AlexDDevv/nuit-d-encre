import "reflect-metadata";
import "dotenv/config";
import { join } from "path";
import { DataSource } from "typeorm";
import { shouldRunMigrations } from "./should-run-migrations";
import { PinoTypeOrmLogger } from "./typeorm-logger";
import { logger } from "../../utils/logger";

const isProduction = process.env.NODE_ENV === "production";

export const dataSource = new DataSource({
    type: "postgres",
    uuidExtension: "pgcrypto",
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || "5432"),
    username: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
    entities: [join(__dirname, "../entities/**/*.{ts,js}")],
    migrations: [join(__dirname, "../migrations/**/*.{ts,js}")],
    synchronize: false,
    // Auto-run des migrations au boot (dev et prod). Instance unique sur
    // CapRover : pas de course multi-instances. Désactivable via
    // DB_MIGRATIONS_RUN="false". Voir should-run-migrations.ts.
    migrationsRun: shouldRunMigrations(process.env.DB_MIGRATIONS_RUN),
    // En production, seulement les erreurs et avertissements, sans les
    // paramètres des requêtes (données personnelles) : voir typeorm-logger.ts.
    logging: isProduction ? ["error", "warn"] : true,
    logger: new PinoTypeOrmLogger(
        logger.child({ module: "typeorm" }),
        isProduction,
    ),
});
