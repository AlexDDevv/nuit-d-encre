import { dataSource } from "../../database/config/datasource";
import { User } from "../../database/entities/user/user";
import { Roles } from "../../types/types";

type GetUser = () => Promise<User | null | undefined>;

/** Aligne des lignes SQL sur l'ordre des clés demandées (clé absente → `fallback`). */
export function alignByKey<T>(
    keys: readonly string[],
    rows: { userBookId: string; value: T }[],
    fallback: T,
): T[] {
    const byKey = new Map(rows.map((r) => [r.userBookId, r.value]));
    return keys.map((key) => (byKey.has(key) ? byKey.get(key)! : fallback));
}

/**
 * Page de la dernière session de la lecture en cours de chaque entrée
 * (même `readingNumber` que l'entrée ; `readOn` puis `createdAt` décroissants).
 * Même règle que `canViewLibrary` : null sauf pour le propriétaire, l'admin
 * ou si la bibliothèque du propriétaire est partagée.
 */
export function makeCurrentPageBatch(getUser: GetUser) {
    return async (
        userBookIds: readonly string[],
    ): Promise<(number | null)[]> => {
        const viewer = await getUser();
        const rows: { userBookId: string; page: number }[] =
            await dataSource.query(
                `SELECT DISTINCT ON (rs."userBookId") rs."userBookId" AS "userBookId", rs."page" AS "page"
             FROM "reading_session" rs
             JOIN "user_book" ub ON ub."id" = rs."userBookId"
             JOIN "user" u ON u."id" = ub."userId"
             WHERE rs."userBookId" = ANY($1)
               AND rs."readingNumber" = ub."readingNumber"
               AND (u."isLibraryPublic" = true OR ub."userId" = $2 OR $3 = true)
             ORDER BY rs."userBookId", rs."readOn" DESC, rs."createdAt" DESC`,
                [userBookIds, viewer?.id ?? null, viewer?.role === Roles.Admin],
            );
        return alignByKey(
            userBookIds,
            rows.map((r) => ({ userBookId: r.userBookId, value: r.page })),
            null,
        );
    };
}

/**
 * Nombre de notes (toutes lectures) par entrée, réservé au propriétaire :
 * la jointure sur `ub."userId" = viewer` renvoie null pour toute autre entrée.
 */
export function makeNoteCountBatch(getUser: GetUser) {
    return async (
        userBookIds: readonly string[],
    ): Promise<(number | null)[]> => {
        const viewer = await getUser();
        if (!viewer) return userBookIds.map(() => null);
        const rows: { userBookId: string; count: string }[] =
            await dataSource.query(
                `SELECT ub."id" AS "userBookId", COUNT(rs."id") FILTER (WHERE rs."note" IS NOT NULL) AS "count"
                 FROM "user_book" ub
                 LEFT JOIN "reading_session" rs ON rs."userBookId" = ub."id"
                 WHERE ub."id" = ANY($1) AND ub."userId" = $2
                 GROUP BY ub."id"`,
                [userBookIds, viewer.id],
            );
        return alignByKey(
            userBookIds,
            rows.map((r) => ({
                userBookId: r.userBookId,
                value: Number(r.count),
            })),
            null as number | null,
        );
    };
}
