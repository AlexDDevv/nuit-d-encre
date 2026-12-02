import { makeUser } from "../test/factories";
import { Roles } from "../types/types";
import {
    bookListVisibility,
    canViewBookList,
    canViewLibrary,
    canViewQuote,
    canViewSessionNote,
    onlyVisibleActions,
    quoteVisibility,
    SILENT_ACTION_TYPES,
} from "./visibility";
import { UserActionType } from "../types/types";
import { SelectQueryBuilder } from "typeorm";

const owner = (isLibraryPublic: boolean) => ({ id: "owner", isLibraryPublic });

// Risque : une bibliothèque privée est lisible par un autre lecteur ou un
// visiteur.
describe("canViewLibrary", () => {
    it("ouvre une bibliothèque partagée à tous, visiteurs compris", () => {
        expect(canViewLibrary(null, owner(true))).toBe(true);
        expect(canViewLibrary(makeUser("other"), owner(true))).toBe(true);
    });

    it("réserve une bibliothèque privée à son propriétaire et à l'admin", () => {
        expect(canViewLibrary(null, owner(false))).toBe(false);
        expect(canViewLibrary(makeUser("other"), owner(false))).toBe(false);
        expect(canViewLibrary(makeUser("owner"), owner(false))).toBe(true);
        expect(
            canViewLibrary(makeUser("admin", Roles.Admin), owner(false)),
        ).toBe(true);
    });
});

// Risque : une note du carnet est lue par un tiers alors qu'elle n'est pas partagée ou que la bibliothèque est privée.
describe("canViewSessionNote", () => {
    it("refuse une note non partagée à un tiers, même bibliothèque publique", () => {
        expect(
            canViewSessionNote(makeUser("other"), owner(true), {
                isShared: false,
            }),
        ).toBe(false);
    });

    it("ouvre une note partagée à un tiers si la bibliothèque est publique", () => {
        expect(
            canViewSessionNote(makeUser("other"), owner(true), {
                isShared: true,
            }),
        ).toBe(true);
    });

    it("refuse une note partagée si la bibliothèque est privée", () => {
        expect(
            canViewSessionNote(makeUser("other"), owner(false), {
                isShared: true,
            }),
        ).toBe(false);
        expect(canViewSessionNote(null, owner(false), { isShared: true })).toBe(
            false,
        );
    });

    it("laisse toujours lire le propriétaire et l'admin", () => {
        expect(
            canViewSessionNote(makeUser("owner"), owner(false), {
                isShared: false,
            }),
        ).toBe(true);
        expect(
            canViewSessionNote(makeUser("admin", Roles.Admin), owner(false), {
                isShared: false,
            }),
        ).toBe(true);
    });
});

// Risque : une action d'XP silencieuse (READING_DAY) apparaît dans un fil, même pour son auteur.
describe("onlyVisibleActions", () => {
    const run = (viewer: ReturnType<typeof makeUser> | null) => {
        const calls: unknown[][] = [];
        const qb = {
            andWhere: (...args: unknown[]) => {
                calls.push(args);
                return qb;
            },
        } as unknown as SelectQueryBuilder<object>;
        onlyVisibleActions(qb, viewer, "a", "u");
        return calls;
    };
    const excludesSilent = (calls: unknown[][]) =>
        calls.some(
            ([, params]) =>
                JSON.stringify(params) ===
                JSON.stringify({ silentActionTypes: SILENT_ACTION_TYPES }),
        );

    it("exclut les types silencieux pour un visiteur et pour le propriétaire", () => {
        expect(SILENT_ACTION_TYPES).toContain(UserActionType.READING_DAY);
        expect(excludesSilent(run(null))).toBe(true);
        expect(excludesSilent(run(makeUser("owner")))).toBe(true);
    });

    it("laisse l'admin voir les actions de bibliothèques privées mais pas les silencieuses", () => {
        const calls = run(makeUser("admin", Roles.Admin));
        expect(excludesSilent(calls)).toBe(true);
        expect(calls).toHaveLength(1);
    });
});

// Risque : une citation « pour moi seul » est lue par un tiers.
describe("visibilité des citations", () => {
    const author = makeUser("author");
    const other = makeUser("other");
    const admin = makeUser("admin", Roles.Admin);
    const quote = (isPrivate: boolean, user = author) => ({ isPrivate, user });

    it("cache une citation privée au visiteur et aux autres lecteurs", () => {
        expect(canViewQuote(null, quote(true))).toBe(false);
        expect(canViewQuote(other, quote(true))).toBe(false);
    });

    it("montre une citation privée à son auteur et à l'admin", () => {
        expect(canViewQuote(author, quote(true))).toBe(true);
        expect(canViewQuote(admin, quote(true))).toBe(true);
    });

    it("montre une citation publique à tous, même d'un compte effacé", () => {
        expect(canViewQuote(null, quote(false))).toBe(true);
        expect(canViewQuote(null, { isPrivate: false, user: null })).toBe(true);
    });

    it("ne filtre rien pour l'admin", () => {
        expect(quoteVisibility(admin, "quote")).toBeNull();
    });

    it("limite le visiteur aux citations publiques", () => {
        const condition = quoteVisibility(null, "quote");
        expect(condition?.sql).toBe("quote.isPrivate = false");
        expect(condition?.params).toEqual({});
    });

    it("ajoute ses propres citations privées au lecteur connecté", () => {
        const condition = quoteVisibility(other, "quote");
        expect(condition?.sql).toContain("quote.isPrivate = false OR");
        expect(condition?.params).toEqual({ quoteViewerId: "other" });
    });
});

// Risque : une liste « pour moi seul » est lue par un tiers.
describe("visibilité des listes", () => {
    const owner = makeUser("owner");
    const other = makeUser("other");
    const admin = makeUser("admin", Roles.Admin);
    const list = (isPrivate: boolean) => ({ isPrivate, user: owner });

    it("cache une liste privée au visiteur et aux autres lecteurs", () => {
        expect(canViewBookList(null, list(true))).toBe(false);
        expect(canViewBookList(other, list(true))).toBe(false);
    });

    it("montre une liste privée à son propriétaire et à l'admin", () => {
        expect(canViewBookList(owner, list(true))).toBe(true);
        expect(canViewBookList(admin, list(true))).toBe(true);
    });

    it("montre une liste publique au visiteur", () => {
        expect(canViewBookList(null, list(false))).toBe(true);
    });

    it("ne filtre rien pour l'admin", () => {
        expect(bookListVisibility(admin, "list")).toBeNull();
    });

    it("limite le visiteur aux listes publiques", () => {
        const condition = bookListVisibility(null, "list");
        expect(condition?.sql).toBe("list.isPrivate = false");
        expect(condition?.params).toEqual({});
    });

    it("ajoute ses propres listes privées au lecteur connecté", () => {
        const condition = bookListVisibility(other, "list");
        expect(condition?.sql).toBe(
            "(list.isPrivate = false OR list.userId = :bookListViewerId)",
        );
        expect(condition?.params).toEqual({ bookListViewerId: "other" });
    });
});
