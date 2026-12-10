import { dataSource } from "../../database/config/datasource";
import { NotificationDraft } from "./notification-types";
import type {
    ReportReason,
    ReportStatus,
    ReportTargetType,
} from "../../types/moderation";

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

/**
 * Décisions rendues sur mes signalements, une par signalement. Le livre est
 * retrouvé selon le contenu (critique, commentaire, citation, note, fiche) ;
 * rien n'est dit de son auteur ni du modérateur.
 */
const REPORT_RESOLVED_INNER = `
    SELECT 'report:' || rp.id AS id, date_trunc('milliseconds', rp."resolvedAt") AS "occurredAt",
           rp."targetType"::text AS "targetType", rp.status::text AS "reportOutcome",
           b.id AS "bookId", b.title AS "bookTitle"
    FROM "report" rp
    LEFT JOIN "book_review" r ON rp."targetType" = 'REVIEW' AND r.id = rp."targetId"
    LEFT JOIN "book_review_comment" c ON rp."targetType" = 'REVIEW_COMMENT' AND c.id = rp."targetId"
    LEFT JOIN "book_review" cr ON cr.id = c."reviewId"
    LEFT JOIN "quote" q ON rp."targetType" = 'QUOTE' AND q.id = rp."targetId"
    LEFT JOIN "reading_session" s ON rp."targetType" = 'READING_NOTE' AND s.id = rp."targetId"
    LEFT JOIN "user_book" ub ON ub.id = s."userBookId"
    LEFT JOIN "book" b ON b.id = COALESCE(r."bookId", cr."bookId", q."bookId", ub."bookId",
                                          CASE WHEN rp."targetType" = 'BOOK' THEN rp."targetId" END)
    WHERE rp."reporterId" = $1 AND rp.status <> 'OPEN' AND rp."resolvedAt" IS NOT NULL
      AND rp."resolvedById" IS DISTINCT FROM $1`;

/** Colonnes communes des contenus masqués, une ligne par contenu. */
const hidden = (type: string, alias: string, from: string, extra = "") => `
    SELECT 'hidden:${type}:' || ${alias}.id AS id,
           date_trunc('milliseconds', ${alias}."moderatedAt") AS "occurredAt",
           '${type}' AS "targetType", ${alias}."moderationReason"::text AS "moderationReason",
           ${extra || `NULL::uuid AS "bookId", NULL AS "bookTitle", NULL::uuid AS "reviewId", NULL::uuid AS "quoteId", NULL::uuid AS "bookListId", NULL AS "bookListName"`}
    ${from}`;

/**
 * Mes contenus masqués par la modération, lus sur les contenus eux-mêmes :
 * lever le masquage retire la notification. Aucun extrait (l'auteur connaît
 * son texte), ni signaleur ni modérateur.
 */
const CONTENT_HIDDEN_INNER = [
    hidden(
        "REVIEW",
        "r",
        `FROM "book_review" r JOIN "book" b ON b.id = r."bookId"
         WHERE r."userId" = $1 AND r."moderatedAt" IS NOT NULL`,
        `b.id AS "bookId", b.title AS "bookTitle", r.id AS "reviewId", NULL::uuid AS "quoteId", NULL::uuid AS "bookListId", NULL AS "bookListName"`,
    ),
    hidden(
        "REVIEW_COMMENT",
        "c",
        `FROM "book_review_comment" c JOIN "book_review" cr ON cr.id = c."reviewId"
         JOIN "book" b ON b.id = cr."bookId"
         WHERE c."userId" = $1 AND c."moderatedAt" IS NOT NULL`,
        `b.id AS "bookId", b.title AS "bookTitle", cr.id AS "reviewId", NULL::uuid AS "quoteId", NULL::uuid AS "bookListId", NULL AS "bookListName"`,
    ),
    hidden(
        "QUOTE",
        "q",
        `FROM "quote" q JOIN "book" b ON b.id = q."bookId"
         WHERE q."userId" = $1 AND q."moderatedAt" IS NOT NULL`,
        `b.id AS "bookId", b.title AS "bookTitle", NULL::uuid AS "reviewId", q.id AS "quoteId", NULL::uuid AS "bookListId", NULL AS "bookListName"`,
    ),
    hidden(
        "BOOK_LIST",
        "bl",
        `FROM "book_list" bl WHERE bl."userId" = $1 AND bl."moderatedAt" IS NOT NULL`,
        `NULL::uuid AS "bookId", NULL AS "bookTitle", NULL::uuid AS "reviewId", NULL::uuid AS "quoteId", bl.id AS "bookListId", bl.name AS "bookListName"`,
    ),
    hidden(
        "READING_NOTE",
        "s",
        `FROM "reading_session" s JOIN "user_book" ub ON ub.id = s."userBookId"
         JOIN "book" b ON b.id = ub."bookId"
         WHERE ub."userId" = $1 AND s."moderatedAt" IS NOT NULL`,
        `b.id AS "bookId", b.title AS "bookTitle", NULL::uuid AS "reviewId", NULL::uuid AS "quoteId", NULL::uuid AS "bookListId", NULL AS "bookListName"`,
    ),
    `
    SELECT 'hidden:PROFILE:' || u.id AS id,
           date_trunc('milliseconds', u."profileModeratedAt") AS "occurredAt",
           'PROFILE' AS "targetType", u."profileModerationReason"::text AS "moderationReason",
           NULL::uuid AS "bookId", NULL AS "bookTitle", NULL::uuid AS "reviewId", NULL::uuid AS "quoteId", NULL::uuid AS "bookListId", NULL AS "bookListName"
    FROM "user" u WHERE u.id = $1 AND u."profileModeratedAt" IS NOT NULL`,
].join("\n    UNION ALL");

const REPORT_RESOLVED_SQL = sorted(REPORT_RESOLVED_INNER);
const CONTENT_HIDDEN_SQL = sorted(CONTENT_HIDDEN_INNER);

/** Lignes d'une source arrivées après la dernière ouverture (`$2`). */
const newRows = (inner: string) => `
    (SELECT COUNT(*) FROM (${inner}) source
      WHERE $2::timestamptz IS NULL OR source."occurredAt" > $2)`;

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
        targetType: (row.targetType as ReportTargetType) ?? null,
        reportOutcome: (row.reportOutcome as ReportStatus) ?? null,
        moderationReason: (row.moderationReason as ReportReason) ?? null,
        bookListId: str(row.bookListId),
        bookListName: str(row.bookListName),
    };
}

/** Les quatre sources du lecteur, chacune limitée à `take` lignes. */
export async function fetchNotificationDrafts(
    userId: string,
    take: number,
): Promise<NotificationDraft[][]> {
    const params = [userId, take];
    const [follows, comments, helpful, likes, resolved, hiddenContent] =
        await Promise.all(
            [
                FOLLOWS_SQL,
                COMMENTS_SQL,
                HELPFUL_SQL,
                LIKES_SQL,
                REPORT_RESOLVED_SQL,
                CONTENT_HIDDEN_SQL,
            ].map((sql) => dataSource.query(sql, params) as Promise<Row[]>),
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
        resolved.map((row) => ({
            ...base(row),
            actor: null,
            type: "REPORT_RESOLVED" as const,
        })),
        hiddenContent.map((row) => ({
            ...base(row),
            actor: null,
            type: "CONTENT_HIDDEN" as const,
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
    + ${newRows(REPORT_RESOLVED_INNER)}
    + ${newRows(CONTENT_HIDDEN_INNER)}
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
