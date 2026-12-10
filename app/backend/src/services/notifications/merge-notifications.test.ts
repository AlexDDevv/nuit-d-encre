import { mergeNotifications } from "./merge-notifications";
import { NotificationDraft } from "./notification-types";

function draft(id: string, iso: string): NotificationDraft {
    return {
        id,
        type: "NEW_FOLLOWER",
        occurredAt: new Date(iso),
        actor: null,
        actorCount: 1,
        book: null,
        reviewId: null,
        quoteId: null,
        commentExcerpt: null,
        quoteExcerpt: null,
        quoteHasSpoiler: false,
        targetType: null,
        reportOutcome: null,
        moderationReason: null,
        bookListId: null,
        bookListName: null,
    };
}

const ids = (items: { id: string }[]) => items.map((item) => item.id);
const all = { offset: 0, limit: 50, seenAt: null };

// Risque : une page répète ou saute une notification, ou un « nouveau » faux
// à la borne de la dernière ouverture.
describe("mergeNotifications", () => {
    it("trie toutes les sources par date décroissante", () => {
        const merged = mergeNotifications(
            [
                [
                    draft("a", "2026-12-08T10:00:00Z"),
                    draft("d", "2026-12-01T10:00:00Z"),
                ],
                [draft("b", "2026-12-07T10:00:00Z")],
                [draft("c", "2026-12-05T10:00:00Z")],
            ],
            all,
        );
        expect(ids(merged)).toEqual(["a", "b", "c", "d"]);
    });

    it("départage deux dates égales par id, sans doublon ni trou entre deux pages", () => {
        const same = "2026-12-08T10:00:00Z";
        const sources = [
            [draft("follow:2", same), draft("follow:4", same)],
            [draft("comment:1", same), draft("comment:3", same)],
        ];
        const first = mergeNotifications(sources, {
            ...all,
            offset: 0,
            limit: 2,
        });
        const second = mergeNotifications(sources, {
            ...all,
            offset: 2,
            limit: 2,
        });
        expect([...ids(first), ...ids(second)]).toEqual([
            "follow:4",
            "follow:2",
            "comment:3",
            "comment:1",
        ]);
    });

    it("ne marque pas nouveau ce qui date exactement de la dernière ouverture", () => {
        const seenAt = new Date("2026-12-08T10:00:00.000Z");
        const merged = mergeNotifications(
            [
                [
                    draft("vu", "2026-12-08T10:00:00.000Z"),
                    draft("neuf", "2026-12-08T10:00:00.001Z"),
                ],
            ],
            { ...all, seenAt },
        );
        expect(merged.map((n) => [n.id, n.isNew])).toEqual([
            ["neuf", true],
            ["vu", false],
        ]);
    });

    it("tient tout pour nouveau quand les notifications n'ont jamais été ouvertes", () => {
        const merged = mergeNotifications(
            [
                [
                    draft("a", "2020-01-01T00:00:00Z"),
                    draft("b", "2026-12-08T00:00:00Z"),
                ],
            ],
            all,
        );
        expect(merged.every((n) => n.isNew)).toBe(true);
        expect(merged).toHaveLength(2);
    });
});
