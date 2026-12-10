import { In } from "typeorm";
import { dataSource } from "../../database/config/datasource";
import type {
    ModerationQueueItem,
    ModerationQueueResult,
    ModerationReasonCount,
    ModerationSummary,
    ModerationTypeCount,
} from "../../database/filteredResults/moderation/moderation-queue-result";
import { User } from "../../database/entities/user/user";
import {
    REPORT_REASONS,
    type ModerationSection,
    type ReportReason,
    type ReportStatus,
    type ReportTargetType,
} from "../../types/moderation";
import { Roles } from "../../types/types";
import { canModerate } from "./moderation-rules";
import { loadTarget, type ModerationTarget } from "./report-target";

/** Un signalement tel que la file le lit. */
export type QueueReportRow = {
    reason: ReportReason;
    details: string | null;
    status: ReportStatus;
    createdAt: Date;
    resolvedAt: Date | null;
    reporterId: string | null;
    targetOwnerId: string | null;
};

const byDateDesc =
    <T>(date: (row: T) => Date | null) =>
    (a: T, b: T) =>
        (date(b)?.getTime() ?? 0) - (date(a)?.getTime() ?? 0);

/**
 * Motifs du plus signalé au moins signalé ; à égalité, dans l'ordre des
 * motifs, comme `mostFrequentReason` : le premier est le motif proposé.
 */
function countReasons(reports: QueueReportRow[]): ModerationReasonCount[] {
    return REPORT_REASONS.map((reason) => ({
        reason,
        count: reports.filter((r) => r.reason === reason).length,
    }))
        .filter((entry) => entry.count > 0)
        .sort((a, b) => b.count - a.count);
}

/**
 * Ligne de la file pour un contenu : ses signalements de la section (au moins
 * un), son état, et ce que le lecteur a le droit d'en savoir et d'en faire.
 */
export function buildQueueItem({
    viewer,
    targetType,
    targetId,
    reports,
    target,
    owner,
    reporters,
}: {
    viewer: User;
    targetType: ReportTargetType;
    targetId: string;
    /** Signalements du contenu dans la section. */
    reports: QueueReportRow[];
    /** Null : contenu supprimé depuis. */
    target: ModerationTarget | null;
    /** Auteur : celui du contenu, sinon celui retenu par le signalement. */
    owner: User | null;
    /** Signaleurs chargés, par id (admin seulement). */
    reporters: Map<string, User>;
}): ModerationQueueItem {
    const newest = [...reports].sort(byDateDesc((r) => r.createdAt));
    const decided = [...reports]
        .filter((r) => r.resolvedAt)
        .sort(byDateDesc((r) => r.resolvedAt));
    const display = target?.display;

    return {
        id: `${targetType}:${targetId}`,
        targetType,
        targetId,
        status: decided[0]?.status ?? "OPEN",
        isDeleted: !target,
        content: display?.content ?? null,
        hasSpoiler: display?.hasSpoiler ?? false,
        owner,
        book: display?.book ?? null,
        author: display?.author ?? null,
        bookList: display?.bookList ?? null,
        userBookId: display?.userBookId ?? null,
        reportCount: reports.length,
        reasons: countReasons(reports),
        firstReportedAt: newest[newest.length - 1].createdAt,
        lastReportedAt: newest[0].createdAt,
        resolvedAt: decided[0]?.resolvedAt ?? null,
        details: newest.flatMap((r) => (r.details ? [r.details] : [])),
        reporters:
            viewer.role === Roles.Admin
                ? newest.map((r) => ({
                      user:
                          (r.reporterId && reporters.get(r.reporterId)) || null,
                      reportedAt: r.createdAt,
                  }))
                : null,
        moderatedAt: target?.moderatedAt ?? null,
        moderationReason: display?.moderationReason ?? null,
        canModerate: canModerate(viewer, owner),
    };
}

/** Masquage en cours de la cible d'un signalement `r` (null : visible ou fiche). */
const MASKED_AT_SQL = `CASE r."targetType"
    WHEN 'REVIEW' THEN (SELECT "moderatedAt" FROM "book_review" WHERE id = r."targetId")
    WHEN 'REVIEW_COMMENT' THEN (SELECT "moderatedAt" FROM "book_review_comment" WHERE id = r."targetId")
    WHEN 'QUOTE' THEN (SELECT "moderatedAt" FROM "quote" WHERE id = r."targetId")
    WHEN 'BOOK_LIST' THEN (SELECT "moderatedAt" FROM "book_list" WHERE id = r."targetId")
    WHEN 'READING_NOTE' THEN (SELECT "moderatedAt" FROM "reading_session" WHERE id = r."targetId")
    WHEN 'PROFILE' THEN (SELECT "profileModeratedAt" FROM "user" WHERE id = r."targetId")
END`;

/**
 * Signalements d'une section. Un masquage levé range ses signalements avec
 * les classés : le contenu est de nouveau en ligne.
 */
const SECTION_SQL: Record<ModerationSection, string> = {
    OPEN: `r.status = 'OPEN'`,
    HIDDEN: `r.status = 'HIDDEN' AND ${MASKED_AT_SQL} IS NOT NULL`,
    CLOSED: `(r.status IN ('DISMISSED', 'RESOLVED')
        OR (r.status = 'HIDDEN' AND ${MASKED_AT_SQL} IS NULL))`,
};

/** À traiter : le plus ancien d'abord ; sinon la décision la plus récente. */
const SECTION_ORDER: Record<ModerationSection, string> = {
    OPEN: `MIN(r."createdAt") ASC`,
    HIDDEN: `MAX(r."resolvedAt") DESC NULLS LAST`,
    CLOSED: `MAX(r."resolvedAt") DESC NULLS LAST`,
};

const GROUP_BY_TARGET = `GROUP BY r."targetType", r."targetId"`;

const countSql = (section: ModerationSection) => `
    SELECT COUNT(*)::int AS count FROM (
        SELECT 1 FROM "report" r WHERE ${SECTION_SQL[section]} ${GROUP_BY_TARGET}
    ) targets`;

type TargetKey = { targetType: ReportTargetType; targetId: string };

const keyOf = ({ targetType, targetId }: TargetKey) =>
    `${targetType}:${targetId}`;

async function countSection(section: ModerationSection): Promise<number> {
    const [row] = (await dataSource.query(countSql(section))) as {
        count: number;
    }[];
    return row.count;
}

/** Une page de la file : une ligne par contenu, ordre total. */
export async function fetchModerationQueue(
    viewer: User,
    section: ModerationSection,
    page: number,
    limit: number,
): Promise<ModerationQueueResult> {
    const condition = SECTION_SQL[section];
    const [keys, totalCount] = await Promise.all([
        dataSource.query(
            `SELECT r."targetType", r."targetId" FROM "report" r
             WHERE ${condition} ${GROUP_BY_TARGET}
             ORDER BY ${SECTION_ORDER[section]}, r."targetType", r."targetId"
             LIMIT $1 OFFSET $2`,
            [limit, (page - 1) * limit],
        ) as Promise<TargetKey[]>,
        countSection(section),
    ]);
    if (keys.length === 0) return { items: [], totalCount };

    const rows = (await dataSource.query(
        `SELECT r."targetType", r."targetId", r.reason, r.details, r.status,
                r."createdAt", r."resolvedAt", r."reporterId", r."targetOwnerId"
         FROM "report" r
         WHERE ${condition}
           AND (r."targetType"::text || ':' || r."targetId") = ANY($1)`,
        [keys.map(keyOf)],
    )) as (QueueReportRow & TargetKey)[];

    const targets = await Promise.all(
        keys.map((key) => loadTarget(key.targetType, key.targetId)),
    );
    const userIds = new Set<string>();
    for (const row of rows) {
        if (row.targetOwnerId) userIds.add(row.targetOwnerId);
        if (viewer.role === Roles.Admin && row.reporterId) {
            userIds.add(row.reporterId);
        }
    }
    const users = new Map(
        userIds.size
            ? (await User.findBy({ id: In([...userIds]) })).map((u) => [
                  u.id,
                  u,
              ])
            : [],
    );

    const items = keys.map((key, i) => {
        const reports = rows.filter((row) => keyOf(row) === keyOf(key));
        const target = targets[i];
        const ownerId = reports.find((r) => r.targetOwnerId)?.targetOwnerId;
        return buildQueueItem({
            viewer,
            ...key,
            reports,
            target,
            owner: target
                ? target.owner
                : ownerId
                  ? (users.get(ownerId) ?? null)
                  : null,
            reporters: users,
        });
    });
    return { items, totalCount };
}

/** Compteurs des trois sections, ouverts par type et plus ancien en attente. */
export async function fetchModerationSummary(): Promise<ModerationSummary> {
    const [open, hidden, closed, openByType, oldest] = await Promise.all([
        countSection("OPEN"),
        countSection("HIDDEN"),
        countSection("CLOSED"),
        dataSource.query(
            `SELECT r."targetType", COUNT(DISTINCT r."targetId")::int AS count
             FROM "report" r WHERE ${SECTION_SQL.OPEN}
             GROUP BY r."targetType" ORDER BY count DESC, r."targetType"`,
        ) as Promise<ModerationTypeCount[]>,
        dataSource.query(
            `SELECT MIN(r."createdAt") AS "oldestOpenAt"
             FROM "report" r WHERE ${SECTION_SQL.OPEN}`,
        ) as Promise<{ oldestOpenAt: Date | null }[]>,
    ]);
    return {
        open,
        hidden,
        closed,
        openByType,
        oldestOpenAt: oldest[0]?.oldestOpenAt ?? null,
    };
}
