import { describe, expect, it } from "vitest";
import {
    badgeLabel,
    latestOccurredAt,
    mergeNotificationPages,
    notificationHref,
} from "./notification";
import { ReaderNotification } from "@/types/types";

function notification(
    overrides: Partial<ReaderNotification> = {},
): ReaderNotification {
    return {
        id: "follow:1",
        type: "NEW_FOLLOWER",
        occurredAt: "2026-12-08T10:00:00.000Z",
        isNew: true,
        actor: { id: "u-ines", userName: "Inès", avatar: null },
        actorCount: 1,
        book: null,
        reviewId: null,
        quoteId: null,
        commentExcerpt: null,
        quoteExcerpt: null,
        quoteHasSpoiler: false,
        ...overrides,
    };
}

const dune = { id: "b1", title: "Dune" };

// Risque : une notification mène à la mauvaise cible.
describe("notificationHref", () => {
    it("mène au profil du nouvel abonné", () => {
        expect(notificationHref(notification())).toBe("/profil/u-ines");
    });

    it("mène aux critiques du livre pour un commentaire ou un vote", () => {
        for (const type of ["REVIEW_COMMENT", "REVIEW_HELPFUL"] as const) {
            expect(
                notificationHref(
                    notification({ type, book: dune, reviewId: "r1" }),
                ),
            ).toBe("/books/b1-dune#critiques");
        }
    });

    it("mène aux citations du livre pour un like", () => {
        expect(
            notificationHref(
                notification({ type: "QUOTE_LIKED", actor: null, book: dune }),
            ),
        ).toBe("/books/b1-dune#citations");
    });

    it("mène à la liste masquée, ou à son propre profil masqué", () => {
        const hidden = { type: "CONTENT_HIDDEN" as const, actor: null };
        expect(
            notificationHref(
                notification({
                    ...hidden,
                    targetType: "BOOK_LIST",
                    bookListId: "l1",
                    bookListName: "Déserts et épices",
                }),
            ),
        ).toBe("/listes/l1-deserts-et-epices");
        expect(
            notificationHref(
                notification({ ...hidden, targetType: "PROFILE" }),
            ),
        ).toBe("/profil");
    });

    it("mène à la section du contenu modéré sur la fiche du livre", () => {
        const resolved = {
            type: "REPORT_RESOLVED" as const,
            actor: null,
            book: dune,
        };
        expect(
            notificationHref(
                notification({ ...resolved, targetType: "QUOTE" }),
            ),
        ).toBe("/books/b1-dune#citations");
        expect(
            notificationHref(
                notification({ ...resolved, targetType: "REVIEW_COMMENT" }),
            ),
        ).toBe("/books/b1-dune#critiques");
        expect(
            notificationHref(notification({ ...resolved, targetType: "BOOK" })),
        ).toBe("/books/b1-dune");
    });
});

// Risque : « Voir plus » montre deux fois un groupe remonté en tête entre deux pages.
describe("mergeNotificationPages", () => {
    const idOf = (item: { id: string }) => item.id;

    it("ajoute la page suivante à la suite", () => {
        const merged = mergeNotificationPages(
            [{ id: "a" }, { id: "b" }],
            [{ id: "c" }],
            2,
            idOf,
        );
        expect(merged.map(idOf)).toEqual(["a", "b", "c"]);
    });

    it("ne répète pas un élément déjà chargé", () => {
        const merged = mergeNotificationPages(
            [{ id: "a" }, { id: "b" }],
            [{ id: "a" }, { id: "c" }],
            2,
            idOf,
        );
        expect(merged.map(idOf)).toEqual(["a", "b", "c"]);
    });

    // Une vieille fin de liste gardée après la nouvelle première page sauterait
    // les notifications arrivées entre-temps au « Voir plus » suivant.
    it("remplace toute la liste au rechargement de la première page", () => {
        const merged = mergeNotificationPages(
            [{ id: "a" }, { id: "b" }, { id: "c" }],
            [{ id: "z" }, { id: "a" }],
            0,
            idOf,
        );
        expect(merged.map(idOf)).toEqual(["z", "a"]);
    });
});

// Risque : le « vu » est posé sur une notification plus ancienne que la plus
// récente affichée (elle resterait « nouvelle ») ou appelé sur une liste vide.
describe("latestOccurredAt", () => {
    it("renvoie la date la plus récente, même dans une liste non triée", () => {
        expect(
            latestOccurredAt([
                notification({ occurredAt: "2026-12-01T10:00:00.000Z" }),
                notification({ occurredAt: "2026-12-08T10:00:00.000Z" }),
                notification({ occurredAt: "2026-12-05T10:00:00.000Z" }),
            ]),
        ).toBe("2026-12-08T10:00:00.000Z");
    });

    it("ne renvoie rien pour une liste vide", () => {
        expect(latestOccurredAt([])).toBeNull();
    });
});

// Risque : une pastille vide affichée à zéro, ou un nombre illisible.
describe("badgeLabel", () => {
    it("n'affiche rien à zéro et plafonne à 9+", () => {
        expect(badgeLabel(0)).toBeNull();
        expect(badgeLabel(9)).toBe("9");
        expect(badgeLabel(10)).toBe("9+");
    });
});
