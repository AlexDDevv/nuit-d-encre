import { dataSource } from "../../database/config/datasource";
import { NotificationDraft } from "./notification-types";

/**
 * Sources des notifications, lues en SQL dans leurs tables (aucune table de
 * notifications) : une requête par source, filtrée sur le propriétaire du
 * contenu (`$1`), sans ses propres actions, triée comme `mergeNotifications`
 * (date puis id décroissants, `COLLATE "C"` pour le même ordre qu'en
 * TypeScript) et limitée à `$2` lignes.
 *
 * Les dates sont tronquées à la milliseconde, la précision d'une `Date` JS :
 * le « vu » renvoyé par le navigateur se compare ainsi à la même valeur que
 * celle qu'il a reçue (sinon la pastille se rallume sur la dernière vue).
 *
 * Votes utiles et likes sont groupés par cible et restent anonymes : aucune
 * colonne de votant ni de likeur n'est lue. Rien n'est notifié sur un contenu
 * masqué par la modération.
 */
/** Avatar d'un lecteur tel que les autres le voient (profil masqué : aucun). */
const PUBLIC_AVATAR_SQL = `CASE WHEN u."profileModeratedAt" IS NULL THEN u.avatar END`;

/** Trie et limite une source, sur ses colonnes de sortie. */
const sorted = (inner: string) => `
    SELECT * FROM (${inner}) source
    ORDER BY source."occurredAt" DESC, source.id COLLATE "C" DESC
    LIMIT $2`;

const FOLLOWS_SQL = sorted(`
    SELECT 'follow:' || f.id AS id, date_trunc('milliseconds', f."createdAt") AS "occurredAt",
           u.id AS "actorId", u."userName" AS "actorName", ${PUBLIC_AVATAR_SQL} AS "actorAvatar"
    FROM "user_follow" f
    JOIN "user" u ON u.id = f."followerId"
    WHERE f."followingId" = $1 AND f."followerId" <> $1`);

const COMMENTS_SQL = sorted(`
    SELECT 'comment:' || c.id AS id, date_trunc('milliseconds', c."createdAt") AS "occurredAt",
           u.id AS "actorId", u."userName" AS "actorName", ${PUBLIC_AVATAR_SQL} AS "actorAvatar",
           b.id AS "bookId", b.title AS "bookTitle", r.id AS "reviewId",
           c.content AS "commentExcerpt"
    FROM "book_review_comment" c
    JOIN "book_review" r ON r.id = c."reviewId"
    JOIN "book" b ON b.id = r."bookId"
    LEFT JOIN "user" u ON u.id = c."userId"
    WHERE r."userId" = $1 AND c."userId" IS DISTINCT FROM $1
      AND c."moderatedAt" IS NULL AND r."moderatedAt" IS NULL`);

const HELPFUL_SQL = sorted(`
    SELECT 'helpful:' || r.id AS id, date_trunc('milliseconds', MAX(v."createdAt")) AS "occurredAt",
           COUNT(*) AS "actorCount",
           b.id AS "bookId", b.title AS "bookTitle", r.id AS "reviewId"
    FROM "book_review_vote" v
    JOIN "book_review" r ON r.id = v."reviewId"
    JOIN "book" b ON b.id = r."bookId"
    WHERE v."isHelpful" = true AND r."userId" = $1 AND v."userId" <> $1
      AND r."moderatedAt" IS NULL
    GROUP BY r.id, b.id`);

const LIKES_SQL = sorted(`
    SELECT 'like:' || q.id AS id, date_trunc('milliseconds', MAX(l."createdAt")) AS "occurredAt",
           COUNT(*) AS "actorCount",
           b.id AS "bookId", b.title AS "bookTitle", q.id AS "quoteId",
           CASE WHEN q."hasSpoiler" THEN NULL ELSE LEFT(q.text, 200) END AS "quoteExcerpt",
           q."hasSpoiler" AS "quoteHasSpoiler"
    FROM "quote_like" l
    JOIN "quote" q ON q.id = l."quoteId"
    JOIN "book" b ON b.id = q."bookId"
    WHERE q."userId" = $1 AND l."userId" <> $1 AND q."moderatedAt" IS NULL
    GROUP BY q.id, b.id`);

type Row = Record<string, unknown>;

const str = (value: unknown) => (value == null ? null : String(value));

function base(row: Row): Omit<NotificationDraft, "type"> {
    return {
        id: String(row.id),
        occurredAt: new Date(row.occurredAt as string | Date),
        actor: row.actorId
            ? {
                  id: String(row.actorId),
                  userName: String(row.actorName),
                  avatar: str(row.actorAvatar),
              }
            : null,
        actorCount: row.actorCount == null ? 1 : Number(row.actorCount),
        book: row.bookId
            ? { id: String(row.bookId), title: String(row.bookTitle) }
            : null,
        reviewId: str(row.reviewId),
        quoteId: str(row.quoteId),
        commentExcerpt: str(row.commentExcerpt),
        quoteExcerpt: str(row.quoteExcerpt),
        quoteHasSpoiler: row.quoteHasSpoiler === true,
    };
}

/** Les quatre sources du lecteur, chacune limitée à `take` lignes. */
export async function fetchNotificationDrafts(
    userId: string,
    take: number,
): Promise<NotificationDraft[][]> {
    const params = [userId, take];
    const [follows, comments, helpful, likes] = await Promise.all(
        [FOLLOWS_SQL, COMMENTS_SQL, HELPFUL_SQL, LIKES_SQL].map(
            (sql) => dataSource.query(sql, params) as Promise<Row[]>,
        ),
    );
    return [
        follows.map((row) => ({ ...base(row), type: "NEW_FOLLOWER" as const })),
        comments.map((row) => ({
            ...base(row),
            type: "REVIEW_COMMENT" as const,
        })),
        helpful.map((row) => ({
            ...base(row),
            actor: null,
            type: "REVIEW_HELPFUL" as const,
        })),
        likes.map((row) => ({
            ...base(row),
            actor: null,
            type: "QUOTE_LIKED" as const,
        })),
    ];
}

const UNREAD_SQL = `
    SELECT
      (SELECT COUNT(*) FROM "user_follow" f
        WHERE f."followingId" = $1 AND f."followerId" <> $1
          AND ($2::timestamptz IS NULL OR date_trunc('milliseconds', f."createdAt") > $2))
    + (SELECT COUNT(*) FROM "book_review_comment" c
        JOIN "book_review" r ON r.id = c."reviewId"
        WHERE r."userId" = $1 AND c."userId" IS DISTINCT FROM $1
          AND c."moderatedAt" IS NULL AND r."moderatedAt" IS NULL
          AND ($2::timestamptz IS NULL OR date_trunc('milliseconds', c."createdAt") > $2))
    + (SELECT COUNT(*) FROM (
        SELECT 1 FROM "book_review_vote" v
        JOIN "book_review" r ON r.id = v."reviewId"
        WHERE v."isHelpful" = true AND r."userId" = $1 AND v."userId" <> $1
          AND r."moderatedAt" IS NULL
        GROUP BY r.id
        HAVING $2::timestamptz IS NULL OR date_trunc('milliseconds', MAX(v."createdAt")) > $2) helpful)
    + (SELECT COUNT(*) FROM (
        SELECT 1 FROM "quote_like" l
        JOIN "quote" q ON q.id = l."quoteId"
        WHERE q."userId" = $1 AND l."userId" <> $1 AND q."moderatedAt" IS NULL
        GROUP BY q.id
        HAVING $2::timestamptz IS NULL OR date_trunc('milliseconds', MAX(l."createdAt")) > $2) likes)
    AS count`;

/** Notifications nouvelles, après regroupement : ce que montrent les points. */
export async function countUnreadNotifications(
    userId: string,
    seenAt: Date | null,
): Promise<number> {
    const rows = (await dataSource.query(UNREAD_SQL, [
        userId,
        seenAt,
    ])) as Row[];
    return Number(rows[0]?.count ?? 0);
}

const MARK_SEEN_SQL = `
    WITH updated AS (
        UPDATE "user"
        SET "notificationsSeenAt" = GREATEST(
            COALESCE("notificationsSeenAt", '-infinity'::timestamptz),
            LEAST($2::timestamptz, now()))
        WHERE id = $1
        RETURNING "notificationsSeenAt"
    )
    SELECT "notificationsSeenAt" FROM updated`;

/**
 * Pose la dernière ouverture à la notification la plus récente affichée :
 * jamais dans le futur, jamais en arrière d'une ouverture déjà enregistrée.
 */
export async function markNotificationsSeenUntil(
    userId: string,
    seenAt: Date,
): Promise<Date> {
    const rows = (await dataSource.query(MARK_SEEN_SQL, [
        userId,
        seenAt,
    ])) as Row[];
    return new Date(rows[0].notificationsSeenAt as string | Date);
}
