import { dataSource } from "../../../database/config/datasource";
import { makeContext, makeUser } from "../../../test/factories";
import { NotificationsResolver } from "./notifications-resolver";

const me = makeUser("me");
const at = "2026-12-08T10:00:00.000Z";

/** Une ligne par source, reconnue à la table qu'elle lit. */
function sourceRows(sql: string): object[] {
    if (sql.includes("book_review_vote")) {
        return [
            {
                id: "helpful:r1",
                occurredAt: at,
                actorCount: "4",
                bookId: "b1",
                bookTitle: "Dune",
                reviewId: "r1",
                voterId: "espion",
            },
        ];
    }
    if (sql.includes("quote_like")) {
        return [
            {
                id: "like:q1",
                occurredAt: at,
                actorCount: "2",
                bookId: "b2",
                bookTitle: "Les Furtifs",
                quoteId: "q1",
                quoteExcerpt: null,
                quoteHasSpoiler: true,
                likerId: "espion",
            },
        ];
    }
    if (sql.includes("book_review_comment")) {
        return [
            {
                id: "comment:c1",
                occurredAt: at,
                actorId: null,
                actorName: null,
                actorAvatar: null,
                bookId: "b3",
                bookTitle: "Station Eleven",
                reviewId: "r3",
                commentExcerpt: "Merci",
            },
        ];
    }
    return [
        {
            id: "follow:f1",
            occurredAt: at,
            actorId: "u2",
            actorName: "Inès",
            actorAvatar: null,
        },
    ];
}

// Risque : un lecteur voit les notifications d'un autre, ses propres actions,
// un votant ou un likeur nommé, ou le texte d'une citation spoiler.
describe("NotificationsResolver", () => {
    const resolver = new NotificationsResolver();
    let query: jest.SpyInstance;

    beforeEach(() => {
        jest.restoreAllMocks();
        query = jest
            .spyOn(dataSource, "query")
            .mockImplementation(async (sql: string) => sourceRows(sql));
    });

    const sqlOf = (table: string) =>
        query.mock.calls
            .map(([sql]) => sql as string)
            .filter((sql) => sql.includes(`"${table}"`));

    it("refuse un visiteur sans rien lire", async () => {
        const visitor = makeContext(null);
        await expect(
            resolver.notifications(20, 0, visitor),
        ).rejects.toMatchObject({
            statusCode: 401,
        });
        await expect(
            resolver.unreadNotificationCount(visitor),
        ).rejects.toMatchObject({
            statusCode: 401,
        });
        await expect(
            resolver.markNotificationsSeen(new Date(at), visitor),
        ).rejects.toMatchObject({ statusCode: 401 });
        expect(query).not.toHaveBeenCalled();
    });

    it("ne lit que les notifications du lecteur courant", async () => {
        await resolver.notifications(20, 0, makeContext(me));
        await resolver.unreadNotificationCount(makeContext(me));
        expect(query.mock.calls.length).toBeGreaterThanOrEqual(5);
        for (const [, params] of query.mock.calls) {
            expect(params[0]).toBe("me");
        }
    });

    it("exclut ses propres actions, sans écarter un commentaire anonymisé", async () => {
        await resolver.notifications(20, 0, makeContext(me));
        expect(sqlOf("book_review_comment")[0]).toMatch(
            /c\."userId" IS DISTINCT FROM \$1/,
        );
        expect(sqlOf("book_review_vote")[0]).toMatch(/v\."userId" <> \$1/);
        expect(sqlOf("quote_like")[0]).toMatch(/l\."userId" <> \$1/);
        expect(sqlOf("user_follow")[0]).toMatch(/f\."followerId" <> \$1/);
    });

    it("ne compte que les votes utiles, dans la liste comme dans la pastille", async () => {
        await resolver.notifications(20, 0, makeContext(me));
        await resolver.unreadNotificationCount(makeContext(me));
        const votes = sqlOf("book_review_vote");
        expect(votes).toHaveLength(2);
        for (const sql of votes) {
            expect(sql).toContain(`v."isHelpful" = true`);
        }
    });

    it("ne nomme jamais un votant ni un likeur", async () => {
        const items = await resolver.notifications(20, 0, makeContext(me));
        const grouped = items.filter(
            (n) => n.type === "REVIEW_HELPFUL" || n.type === "QUOTE_LIKED",
        );
        expect(grouped).toHaveLength(2);
        for (const n of grouped) expect(n.actor).toBeNull();
        expect(grouped.map((n) => n.actorCount).sort()).toEqual([2, 4]);
    });

    it("garde un commentaire anonymisé, sans acteur", async () => {
        const items = await resolver.notifications(20, 0, makeContext(me));
        const comment = items.find((n) => n.type === "REVIEW_COMMENT");
        expect(comment).toMatchObject({ actor: null, commentExcerpt: "Merci" });
    });

    it("ne renvoie pas le texte d'une citation spoiler", async () => {
        const items = await resolver.notifications(20, 0, makeContext(me));
        expect(sqlOf("quote_like")[0]).toMatch(
            /CASE WHEN q\."hasSpoiler" THEN NULL/,
        );
        expect(items.find((n) => n.type === "QUOTE_LIKED")).toMatchObject({
            quoteExcerpt: null,
            quoteHasSpoiler: true,
        });
    });

    it("date et compare à la milliseconde, la précision que le navigateur renvoie", async () => {
        await resolver.notifications(20, 0, makeContext(me));
        await resolver.unreadNotificationCount(makeContext(me));
        const [list, count] = [
            query.mock.calls.slice(0, 6),
            query.mock.calls[6],
        ];
        for (const [sql] of list) {
            expect(sql).toMatch(/date_trunc\('milliseconds', /);
        }
        // 4 sources + signalements traités (1) + contenus masqués (6 tables).
        expect(count[0].match(/date_trunc\('milliseconds', /g)).toHaveLength(
            11,
        );
    });

    it("borne la page à 50 notifications", async () => {
        await resolver.notifications(500, 0, makeContext(me));
        expect(query).toHaveBeenCalledTimes(6);
        for (const [, params] of query.mock.calls) {
            expect(params[1]).toBe(51);
        }
    });

    it("ne fait jamais reculer ni avancer dans le futur la dernière ouverture", async () => {
        query.mockResolvedValue([{ notificationsSeenAt: new Date(at) }]);
        const seen = await resolver.markNotificationsSeen(
            new Date("2099-01-01T00:00:00Z"),
            makeContext(me),
        );
        const [sql, params] = query.mock.calls[0];
        expect(sql).toMatch(/GREATEST/);
        expect(sql).toMatch(/LEAST\(\$2::timestamptz, now\(\)\)/);
        expect(params[0]).toBe("me");
        expect(seen).toEqual(new Date(at));
    });

    it("garde pour les pages suivantes la borne de « nouveau » de la première", async () => {
        const seenNow = Object.assign(makeUser("me"), {
            notificationsSeenAt: new Date("2026-12-09T00:00:00.000Z"),
        });
        const items = await resolver.notifications(
            20,
            0,
            makeContext(seenNow),
            new Date("2026-12-01T00:00:00.000Z"),
        );
        expect(items.length).toBeGreaterThan(0);
        expect(items.every((n) => n.isNew)).toBe(true);
    });

    it("donne la dernière ouverture au lecteur courant seulement", async () => {
        await expect(
            resolver.notificationsSeenAt(makeContext(null)),
        ).rejects.toMatchObject({ statusCode: 401 });
        const seenAt = new Date("2026-12-09T00:00:00.000Z");
        expect(
            await resolver.notificationsSeenAt(
                makeContext(
                    Object.assign(makeUser("me"), {
                        notificationsSeenAt: seenAt,
                    }),
                ),
            ),
        ).toEqual(seenAt);
    });
});
