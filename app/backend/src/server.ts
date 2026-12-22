import { ApolloServer } from "@apollo/server";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import Cookies from "cookies";
import express from "express";
import http from "http";
import dotenv from "dotenv";
import { buildSchema } from "type-graphql";
import { dataSource } from "./database/config/datasource";
import { AuthResolver } from "./graphql/resolvers/user/auth-resolver";
import { AccountEmailResolver } from "./graphql/resolvers/user/account-email-resolver";
import { customAuthChecker } from "./middlewares/auth-checker";
import { formatError } from "./middlewares/format-error";
import { QUERY_LIMITS, queryLimitsRule } from "./middlewares/query-limits";
import {
    startLibraryImportWorker,
    stopLibraryImportWorker,
} from "./services/libraryImport/library-import-worker";
import { createAdmin } from "./scripts/create-admin";
import { seedTitles } from "./scripts/seed-titles";
import { CategoryResolver } from "./graphql/resolvers/category/category-resolver";
import { BooksResolver } from "./graphql/resolvers/book/book-resolver";
import { AuthorsResolver } from "./graphql/resolvers/author/author-resolver";
import { UserActionsResolver } from "./graphql/resolvers/user/user-actions-resolver";
import { QuotesResolver } from "./graphql/resolvers/book/quotes-resolver";
import {
    BookListItemResolver,
    BookListsResolver,
} from "./graphql/resolvers/book/book-lists-resolver";
import { ReadingSessionsResolver } from "./graphql/resolvers/user/reading-sessions-resolver";
import { UserBooksResolver } from "./graphql/resolvers/user/user-books-resolver";
import { BookReviewsResolver } from "./graphql/resolvers/book/book-review-resolver";
import { BookReviewVotesResolver } from "./graphql/resolvers/book/book-review-vote-resolver";
import { BookReviewCommentsResolver } from "./graphql/resolvers/book/book-review-comment-resolver";
import { BookRecommendationsResolver } from "./graphql/resolvers/book/book-recommendation-resolver";
import { ProfileResolver } from "./graphql/resolvers/user/profile-resolver";
import { FollowResolver } from "./graphql/resolvers/user/follow-resolver";
import { FeedResolver } from "./graphql/resolvers/user/feed-resolver";
import { NotificationsResolver } from "./graphql/resolvers/user/notifications-resolver";
import { ReadingGoalResolver } from "./graphql/resolvers/gamification/reading-goal-resolver";
import { YearInReviewResolver } from "./graphql/resolvers/user/year-in-review-resolver";
import { LeaderboardResolver } from "./graphql/resolvers/gamification/leaderboard-resolver";
import { TitleResolver } from "./graphql/resolvers/gamification/title-resolver";
import { XpRewardsResolver } from "./graphql/resolvers/gamification/xp-rewards-resolver";
import { RecommendationsResolver } from "./graphql/resolvers/book/recommendations-resolver";
import { BookSearchResolver } from "./graphql/resolvers/book/book-search-resolver";
import { AdminResolver } from "./graphql/resolvers/admin/admin-resolver";
import { SiteBannersResolver } from "./graphql/resolvers/banner/site-banner-resolver";
import { LibraryImportResolver } from "./graphql/resolvers/libraryImport/library-import-resolver";
import { StatsResolver } from "./graphql/resolvers/stats/stats-resolver";
import { ModerationResolver } from "./graphql/resolvers/moderation/moderation-resolver";
import { ReportResolver } from "./graphql/resolvers/moderation/report-resolver";
import { PrivacyResolver } from "./graphql/resolvers/user/privacy-resolver";
import { createLoaders } from "./graphql/dataloaders";
import { createUserResolver } from "./utils/current-user";
import { Context } from "./types/types";
import { getClientIp } from "./utils/client-ip";
import { startRetentionSchedule } from "./services/rgpd/retention-scheduler";
import {
    flushErrorReporting,
    reportError,
} from "./services/monitoring/error-reporting";
import { mountRoutes } from "./http-app";
import { logger } from "./utils/logger";

dotenv.config(); // Load environment variables from .env file

// Variables indispensables : échouer au démarrage plutôt qu'au premier
// login (JWT_SECRET n'était vérifié qu'à la signature du jeton).
for (const name of ["COOKIE_SECRET", "JWT_SECRET", "APP_PORT"]) {
    if (!process.env[name]) {
        throw new Error(`${name} is not defined in environment variables.`);
    }
}

(async () => {
    try {
        // Initialize the data source (e.g., connect to a database)
        await dataSource.initialize();

        // Safety net: the unaccent extension is created by the initial
        // migration, but keep this in case the database predates migrations.
        // Required by all search queries (book, author, user library).
        await dataSource.query("CREATE EXTENSION IF NOT EXISTS unaccent");

        // Create Admin user if doesn't exist
        await createAdmin();

        // Seed titles
        await seedTitles();

        // Constructing the GraphQL schema with TypeGraphQL
        // Replace the resolvers array with your actual resolvers
        const schema = await buildSchema({
            resolvers: [
                AuthResolver,
                RecommendationsResolver,
                AccountEmailResolver,
                CategoryResolver,
                BooksResolver,
                AuthorsResolver,
                UserActionsResolver,
                UserBooksResolver,
                ReadingSessionsResolver,
                QuotesResolver,
                BookListsResolver,
                BookListItemResolver,
                BookReviewsResolver,
                BookReviewVotesResolver,
                BookReviewCommentsResolver,
                BookRecommendationsResolver,
                ProfileResolver,
                FollowResolver,
                FeedResolver,
                NotificationsResolver,
                TitleResolver,
                XpRewardsResolver,
                LeaderboardResolver,
                ReadingGoalResolver,
                YearInReviewResolver,
                BookSearchResolver,
                AdminResolver,
                SiteBannersResolver,
                StatsResolver,
                PrivacyResolver,
                ReportResolver,
                ModerationResolver,
                LibraryImportResolver,
            ],
            validate: true, // Activate validation for input fields
            authChecker: customAuthChecker,
            // Écrit schema.graphql sur disque : utile en dev, désactivé en prod
            // (conteneur non-root en lecture seule sur /app).
            emitSchemaFile: process.env.NODE_ENV !== "production",
        });

        const app = express();
        const httpServer = http.createServer(app);

        const server = new ApolloServer<Context>({
            schema,
            formatError,
            // Profondeur et largeur bornées : refus avant tout resolver.
            validationRules: [queryLimitsRule(QUERY_LIMITS)],
            logger: logger.child({ module: "apollo" }),
            // Arrêt propre : les requêtes en cours finissent avant la fermeture.
            plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
            // SIGTERM géré plus bas (Apollo, logs, base) : pas de second
            // gestionnaire d'Apollo qui relancerait le signal.
            stopOnTerminationSignals: false,
        });
        await server.start();

        mountRoutes(app, server, {
            ping: () => dataSource.query("SELECT 1"),
            context: async ({ req, res }) => {
                // En prod, le TLS est terminé par le reverse proxy et le back
                // reçoit du HTTP interne. Sans cette option, la lib `cookies`
                // croit être sur une connexion non chiffrée et lève une
                // exception plutôt que de poser un cookie `secure` (échec 500
                // silencieux du login). On lui indique explicitement l'état
                // sécurisé, aligné sur la condition de `setAuthCookie`.
                const cookies = new Cookies(req, res, {
                    keys: [process.env.COOKIE_SECRET as string],
                    secure: process.env.NODE_ENV === "production",
                });

                const ip = getClientIp(req);

                // Résolution paresseuse + mémoïsée de l'utilisateur, partagée
                // par l'authChecker, les resolvers et les DataLoaders.
                const getUser = createUserResolver(cookies);

                return {
                    cookies,
                    ip,
                    getUser,
                    loaders: createLoaders(getUser),
                };
            },
        });

        const port = Number(process.env.APP_PORT) || 4000;
        await new Promise<void>((resolve) =>
            httpServer.listen({ port }, resolve),
        );

        // Purge du journal (13 mois) et des comptes inactifs (3 ans).
        startRetentionSchedule();
        // Livres importés absents du catalogue, cherchés en tâche de fond.
        startLibraryImportWorker();

        // Arrêt demandé par Docker (déploiement, redémarrage) : plus de
        // nouvelles requêtes, celles en cours finissent, erreurs envoyées.
        process.once("SIGTERM", () => {
            logger.info("Arrêt demandé (SIGTERM)");
            stopLibraryImportWorker();
            void (async () => {
                await server.stop();
                await flushErrorReporting();
                await dataSource.destroy();
                process.exit(0);
            })();
        });

        logger.info({ port }, "Serveur prêt");
    } catch (error) {
        logger.fatal({ err: error }, "Échec du démarrage");
        reportError(error);
        await flushErrorReporting();
        process.exit(1);
    }
})();
