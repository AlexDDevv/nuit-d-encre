import { makeUser } from "../../test/factories";
import type { ReportReason, ReportStatus } from "../../types/moderation";
import { Roles } from "../../types/types";
import { buildQueueItem, type QueueReportRow } from "./moderation-queue";
import type { ModerationTarget } from "./report-target";

const author = makeUser("author");
const moderator = makeUser("moderator", Roles.Moderator);
const admin = makeUser("admin", Roles.Admin);
const lina = makeUser("lina");
const theo = makeUser("theo");

function target(owner = author): ModerationTarget {
    return {
        owner,
        moderatedAt: null,
        isHidden: false,
        canView: () => true,
        display: {
            content: "Paul devient empereur.",
            hasSpoiler: false,
            book: null,
            author: null,
            bookList: null,
            userBookId: null,
            moderationReason: null,
        },
    };
}

function report(
    reason: ReportReason,
    over: Partial<QueueReportRow> = {},
): QueueReportRow {
    return {
        reason,
        details: null,
        status: "OPEN" as ReportStatus,
        createdAt: new Date("2026-12-06T10:00:00Z"),
        resolvedAt: null,
        reporterId: lina.id,
        targetOwnerId: author.id,
        ...over,
    };
}

const reporters = new Map([
    [lina.id, lina],
    [theo.id, theo],
]);

const item = (over: Partial<Parameters<typeof buildQueueItem>[0]> = {}) =>
    buildQueueItem({
        viewer: admin,
        targetType: "REVIEW",
        targetId: "review-1",
        reports: [report("SPAM")],
        target: target(),
        owner: author,
        reporters,
        ...over,
    });

// Risque : le modérateur apprend qui a signalé (réservé à l'admin, pour
// repérer un signaleur abusif).
describe("buildQueueItem · signaleurs", () => {
    const reports = [
        report("SPAM", { reporterId: lina.id }),
        report("SPAM", {
            reporterId: theo.id,
            createdAt: new Date("2026-12-08T10:00:00Z"),
        }),
    ];

    it("ne nomme aucun signaleur au modérateur", () => {
        expect(item({ viewer: moderator, reports }).reporters).toBeNull();
    });

    it("nomme les signaleurs à l'admin, du plus récent au plus ancien", () => {
        expect(item({ reports }).reporters?.map((r) => r.user?.id)).toEqual([
            theo.id,
            lina.id,
        ]);
    });
});

// Risque : une action proposée au modérateur sur un contenu de l'admin ou le
// sien, que le serveur refuserait ensuite (ou l'inverse : l'admin bloqué).
describe("buildQueueItem · actions ouvertes", () => {
    it("ferme les actions du modérateur sur un contenu de l'admin", () => {
        expect(
            item({ viewer: moderator, target: target(admin), owner: admin })
                .canModerate,
        ).toBe(false);
    });

    it("ferme les actions du modérateur sur son propre contenu", () => {
        expect(
            item({
                viewer: moderator,
                target: target(moderator),
                owner: moderator,
            }).canModerate,
        ).toBe(false);
    });

    it("ouvre les actions de l'admin sur le contenu d'un modérateur", () => {
        expect(
            item({ target: target(moderator), owner: moderator }).canModerate,
        ).toBe(true);
    });

    it("juge l'auteur d'un contenu supprimé depuis sur le signalement", () => {
        const result = item({ viewer: moderator, target: null, owner: admin });
        expect(result.isDeleted).toBe(true);
        expect(result.canModerate).toBe(false);
    });
});

// Risque : le motif proposé au masquage n'est pas le plus signalé (le front
// prend le premier), ou change d'un chargement à l'autre à égalité.
describe("buildQueueItem · motifs", () => {
    it("range les motifs du plus signalé au moins signalé, à égalité dans l'ordre des motifs", () => {
        const reasons = item({
            reports: [
                report("OTHER"),
                report("HARASSMENT"),
                report("OTHER"),
                report("SPAM"),
                report("HARASSMENT"),
            ],
        }).reasons;
        expect(reasons).toEqual([
            { reason: "HARASSMENT", count: 2 },
            { reason: "OTHER", count: 2 },
            { reason: "SPAM", count: 1 },
        ]);
    });
});

// Risque : un contenu classé puis masqué (ou l'inverse) affiché avec une
// ancienne décision.
describe("buildQueueItem · décision", () => {
    it("retient la décision la plus récente", () => {
        const result = item({
            reports: [
                report("SPAM", {
                    status: "HIDDEN",
                    resolvedAt: new Date("2026-12-09T10:00:00Z"),
                }),
                report("SPAM", {
                    status: "DISMISSED",
                    resolvedAt: new Date("2026-12-07T10:00:00Z"),
                }),
            ],
        });
        expect(result.status).toBe("HIDDEN");
        expect(result.resolvedAt).toEqual(new Date("2026-12-09T10:00:00Z"));
    });
});
