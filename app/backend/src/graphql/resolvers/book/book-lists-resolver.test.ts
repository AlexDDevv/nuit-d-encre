import { Book } from "../../../database/entities/book/book";
import { BookList } from "../../../database/entities/book/book-list";
import { BookListItem } from "../../../database/entities/book/book-list-item";
import { dataSource } from "../../../database/config/datasource";
import {
    removeBookListSharedAction,
    syncBookListPublication,
} from "../../../services/bookLists/book-list-publication";
import { rateLimiter } from "../../../middlewares/rate-limiter";
import {
    makeContext,
    makeUser,
    stubPersistence,
} from "../../../test/factories";
import { Roles } from "../../../types/types";
import { BookListsResolver } from "./book-lists-resolver";

jest.mock("../../../services/bookLists/book-list-publication");
jest.mock("../../../database/config/datasource", () => ({
    dataSource: { transaction: jest.fn() },
}));

const transactionMock = dataSource.transaction as jest.Mock;

const syncPublication = syncBookListPublication as jest.Mock;
const removeShared = removeBookListSharedAction as jest.Mock;

const owner = makeUser("owner");
const stranger = makeUser("stranger");
const admin = makeUser("admin", Roles.Admin);

function makeList(over: Partial<BookList> = {}): BookList {
    return Object.assign(new BookList(), {
        id: "list-1",
        name: "Polars nordiques",
        description: null,
        isPrivate: true,
        user: owner,
        ...over,
    });
}

describe("BookListsResolver", () => {
    const resolver = new BookListsResolver();

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
        rateLimiter.reset();
        stubPersistence(BookList);
        jest.spyOn(BookList, "count").mockResolvedValue(0);
        syncPublication.mockResolvedValue(0);
        // Transaction : verrou sans effet, comptage et enregistrement délégués
        // aux statiques espionnés ci-dessus.
        transactionMock.mockImplementation(async (callback) =>
            callback({
                findOne: jest.fn(),
                count: (_entity: unknown, options: unknown) =>
                    BookList.count(options as never),
                save: (entity: BookList) => entity.save(),
            }),
        );
    });

    // Risque : une liste vide de nom, publique par accident, ou au-delà du
    // plafond de 50.
    describe("createBookList", () => {
        it("refuse un visiteur", async () => {
            await expect(
                resolver.createBookList({ name: "A" }, makeContext(null)),
            ).rejects.toThrow();
        });

        it("refuse un nom fait d'espaces", async () => {
            await expect(
                resolver.createBookList({ name: "   " }, makeContext(owner)),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("refuse une 51e liste", async () => {
            jest.spyOn(BookList, "count").mockResolvedValue(50);
            await expect(
                resolver.createBookList(
                    { name: "Une de plus" },
                    makeContext(owner),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("signale le plafond de listes par un code dédié", async () => {
            jest.spyOn(BookList, "count").mockResolvedValue(50);
            await expect(
                resolver.createBookList(
                    { name: "Une de plus" },
                    makeContext(owner),
                ),
            ).rejects.toMatchObject({ code: "BOOK_LIST_LIMIT" });
        });

        it("crée une liste privée par défaut, description vide ramenée à null", async () => {
            const list = await resolver.createBookList(
                { name: "  Polars nordiques ", description: "" },
                makeContext(owner),
            );
            expect(list.name).toBe("Polars nordiques");
            expect(list.isPrivate).toBe(true);
            expect(list.description).toBeNull();
            expect(list.user).toBe(owner);
        });
    });

    // Risque : un lecteur modifie la liste d'un autre.
    describe("updateBookList", () => {
        it("renvoie NOT_FOUND pour la liste d'un autre", async () => {
            const findOne = jest
                .spyOn(BookList, "findOne")
                .mockResolvedValue(null);
            await expect(
                resolver.updateBookList(
                    "list-1",
                    { name: "Volée" },
                    makeContext(stranger),
                ),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(findOne).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { id: "list-1", user: { id: "stranger" } },
                }),
            );
        });

        it("synchronise la publication et renvoie l'XP gagnée", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(makeList());
            syncPublication.mockResolvedValue(20);

            const list = await resolver.updateBookList(
                "list-1",
                { isPrivate: false },
                makeContext(owner),
            );

            expect(list.isPrivate).toBe(false);
            expect(syncPublication).toHaveBeenCalledWith("list-1");
            expect(list.xpGained).toBe(20);
        });
    });

    // Risque : un lecteur supprime la liste d'un autre, ou une liste
    // supprimée reste annoncée dans le fil.
    describe("deleteBookList", () => {
        it("renvoie NOT_FOUND pour la liste privée d'un autre", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(makeList());
            await expect(
                resolver.deleteBookList("list-1", makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 404 });
        });

        it("refuse la liste publique d'un autre", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(
                makeList({ isPrivate: false }),
            );
            await expect(
                resolver.deleteBookList("list-1", makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 403 });
            expect(removeShared).not.toHaveBeenCalled();
        });

        it("laisse l'admin supprimer et retire l'annonce du fil", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(
                makeList({ isPrivate: false }),
            );
            await expect(
                resolver.deleteBookList("list-1", makeContext(admin)),
            ).resolves.toBe(true);
            expect(removeShared).toHaveBeenCalledWith("list-1");
        });

        it("laisse le propriétaire supprimer sa liste", async () => {
            jest.spyOn(BookList, "findOne").mockResolvedValue(makeList());
            await expect(
                resolver.deleteBookList("list-1", makeContext(owner)),
            ).resolves.toBe(true);
        });
    });
});

type Where = Record<string, unknown>;

/** Égalité partielle imbriquée, comme un `where` TypeORM simple. */
function matches(entity: unknown, where: Where): boolean {
    return Object.entries(where).every(([key, value]) => {
        const field = (entity as Record<string, unknown>)?.[key];
        if (value && typeof value === "object") {
            return field != null && matches(field, value as Where);
        }
        return field === value;
    });
}

/**
 * Faux `EntityManager` en mémoire : listes et éléments, `find` / `count` /
 * `save` / `remove` / `update`, tri par position quand il est demandé.
 */
function fakeManager(lists: BookList[], items: BookListItem[]) {
    const rows = (entity: unknown) =>
        (entity === BookList ? lists : items) as unknown[];
    const filter = (entity: unknown, options: { where?: Where } = {}) =>
        rows(entity).filter(
            (row) => !options.where || matches(row, options.where),
        );
    const manager = {
        find: jest.fn(
            async (
                entity: unknown,
                options: { where?: Where; order?: Record<string, string> } = {},
            ) => {
                const found = filter(entity, options) as BookListItem[];
                return options.order?.position
                    ? [...found].sort(
                          (a, b) =>
                              a.position - b.position ||
                              a.id.localeCompare(b.id),
                      )
                    : found;
            },
        ),
        count: jest.fn(
            async (entity: unknown, options: { where?: Where } = {}) =>
                filter(entity, options).length,
        ),
        save: jest.fn(async (value: BookListItem | BookListItem[]) => {
            for (const row of Array.isArray(value) ? value : [value]) {
                if (row instanceof BookListItem && !items.includes(row)) {
                    row.id = row.id ?? `new-${items.length}`;
                    items.push(row);
                }
            }
            return value;
        }),
        remove: jest.fn(async (row: BookListItem) => {
            items.splice(items.indexOf(row), 1);
            return row;
        }),
        update: jest.fn(async () => ({ affected: 1 })),
        // Verrou du lecteur : sans effet en mémoire.
        findOne: jest.fn(async () => null),
    };
    transactionMock.mockImplementation(async (callback) => callback(manager));
    return manager;
}

function makeItem(list: BookList, bookId: string, position: number) {
    return Object.assign(new BookListItem(), {
        id: `${list.id}:${bookId}`,
        list,
        book: { id: bookId },
        position,
        note: null,
    });
}

describe("BookListsResolver, livres d'une liste", () => {
    const resolver = new BookListsResolver();
    const book = Object.assign(new Book(), { id: "book-9", title: "Neige" });

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
        rateLimiter.reset();
        syncPublication.mockResolvedValue(0);
        jest.spyOn(Book, "findOne").mockResolvedValue(book);
        jest.spyOn(BookList, "find").mockResolvedValue([]);
    });

    // Risque : un lecteur range un livre dans la liste d'un autre, ou casse
    // l'ordre d'une liste.
    describe("setBookInLists", () => {
        it("refuse tout l'appel si une des listes n'est pas au lecteur", async () => {
            const mine = makeList({ id: "mine" });
            const theirs = makeList({ id: "theirs", user: stranger });
            const manager = fakeManager([mine, theirs], []);

            await expect(
                resolver.setBookInLists(
                    "book-9",
                    ["mine", "theirs"],
                    makeContext(owner),
                ),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(manager.save).not.toHaveBeenCalled();
        });

        it("ajoute le livre en fin de liste", async () => {
            const list = makeList();
            const items = [makeItem(list, "a", 0), makeItem(list, "b", 1)];
            fakeManager([list], items);

            await resolver.setBookInLists(
                "book-9",
                ["list-1"],
                makeContext(owner),
            );

            const added = items.find((item) => item.book.id === "book-9");
            expect(added?.position).toBe(2);
            expect(added?.list).toBe(list);
        });

        it("retire le livre décoché et resserre les positions", async () => {
            const list = makeList();
            const items = [
                makeItem(list, "a", 0),
                makeItem(list, "book-9", 1),
                makeItem(list, "c", 2),
            ];
            fakeManager([list], items);

            await resolver.setBookInLists("book-9", [], makeContext(owner));

            expect(items.map((item) => [item.book.id, item.position])).toEqual([
                ["a", 0],
                ["c", 1],
            ]);
        });

        it("refuse d'ajouter un 201e livre", async () => {
            const list = makeList();
            const items = Array.from({ length: 200 }, (_, i) =>
                makeItem(list, `b${i}`, i),
            );
            fakeManager([list], items);

            await expect(
                resolver.setBookInLists(
                    "book-9",
                    ["list-1"],
                    makeContext(owner),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it("signale le plafond de livres par un code dédié", async () => {
            const list = makeList();
            fakeManager(
                [list],
                Array.from({ length: 200 }, (_, i) =>
                    makeItem(list, `b${i}`, i),
                ),
            );
            await expect(
                resolver.setBookInLists(
                    "book-9",
                    ["list-1"],
                    makeContext(owner),
                ),
            ).rejects.toMatchObject({ code: "BOOK_LIST_FULL" });
        });

        it("renvoie l'XP gagnée par la publication", async () => {
            fakeManager([makeList({ isPrivate: false })], []);
            syncPublication.mockResolvedValueOnce(20);

            const result = await resolver.setBookInLists(
                "book-9",
                ["list-1"],
                makeContext(owner),
            );

            expect(syncPublication).toHaveBeenCalledWith("list-1");
            expect(result.xpGained).toBe(20);
        });
    });

    // Risque : un réordonnancement sur un état périmé perd un livre, ou un
    // lecteur modifie la liste d'un autre.
    describe("reorderBookList et removeBookListItem", () => {
        it("refuse un ordre périmé sans rien modifier", async () => {
            const list = makeList();
            const items = [makeItem(list, "a", 0), makeItem(list, "b", 1)];
            jest.spyOn(BookList, "findOne").mockResolvedValue(list);
            const manager = fakeManager([list], items);

            await expect(
                resolver.reorderBookList(
                    "list-1",
                    ["list-1:b", "list-1:gone"],
                    makeContext(owner),
                ),
            ).rejects.toMatchObject({ statusCode: 400 });
            expect(manager.save).not.toHaveBeenCalled();
        });

        it("applique un ordre valide", async () => {
            const list = makeList();
            const items = [makeItem(list, "a", 0), makeItem(list, "b", 1)];
            jest.spyOn(BookList, "findOne").mockResolvedValue(list);
            fakeManager([list], items);

            await resolver.reorderBookList(
                "list-1",
                ["list-1:b", "list-1:a"],
                makeContext(owner),
            );

            expect(items.map((item) => [item.book.id, item.position])).toEqual([
                ["a", 1],
                ["b", 0],
            ]);
        });

        it("renvoie NOT_FOUND pour l'élément de la liste d'un autre", async () => {
            const findOne = jest
                .spyOn(BookListItem, "findOne")
                .mockResolvedValue(null);

            await expect(
                resolver.removeBookListItem("item-1", makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(findOne).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: {
                        id: "item-1",
                        list: { user: { id: "stranger" } },
                    },
                }),
            );
        });
    });
});

/** Faux query builder : `where` remplace les conditions, comme TypeORM. */
function fakeQueryBuilder() {
    const conditions: { sql: string; params?: unknown }[] = [];
    const qb: Record<string, unknown> = {};
    const chain = () => qb;
    for (const method of [
        "leftJoinAndSelect",
        "orderBy",
        "addOrderBy",
        "offset",
        "limit",
        "take",
    ]) {
        qb[method] = jest.fn(chain);
    }
    qb.where = jest.fn((sql: string, params?: unknown) => {
        conditions.length = 0;
        conditions.push({ sql, params });
        return qb;
    });
    qb.andWhere = jest.fn((sql: string, params?: unknown) => {
        conditions.push({ sql, params });
        return qb;
    });
    qb.getManyAndCount = jest.fn(async () => [[], 0]);
    qb.getMany = jest.fn(async () => []);
    return { qb, conditions };
}

// Risque : une liste privée, ou ses livres, sont lus par un tiers.
describe("BookListsResolver, lectures", () => {
    const resolver = new BookListsResolver();

    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("renvoie NOT_FOUND pour la liste privée d'un autre", async () => {
        jest.spyOn(BookList, "findOne").mockResolvedValue(makeList());
        await expect(
            resolver.bookList("list-1", makeContext(stranger)),
        ).rejects.toMatchObject({ statusCode: 404 });
    });

    it("renvoie NOT_FOUND pour les livres d'une liste privée vue par un visiteur", async () => {
        jest.spyOn(BookList, "findOne").mockResolvedValue(makeList());
        await expect(
            resolver.bookListItems("list-1", 1, 24, makeContext(null)),
        ).rejects.toMatchObject({ statusCode: 404 });
    });

    it("laisse charger une liste entière (200 livres), pas au-delà", async () => {
        jest.spyOn(BookList, "findOne").mockResolvedValue(makeList());
        const { qb } = fakeQueryBuilder();
        jest.spyOn(BookListItem, "createQueryBuilder").mockReturnValue(
            qb as never,
        );

        await resolver.bookListItems("list-1", 1, 500, makeContext(owner));

        expect(qb.limit).toHaveBeenCalledWith(200);
    });

    it("limite le visiteur aux listes publiques d'un lecteur", async () => {
        const { qb, conditions } = fakeQueryBuilder();
        jest.spyOn(BookList, "createQueryBuilder").mockReturnValue(qb as never);

        await resolver.userBookLists("owner", 1, 12, makeContext(null));

        expect(conditions.map((c) => c.sql)).toContain(
            "list.isPrivate = false",
        );
    });

    it("ne montre sur la fiche que des listes publiques, sans dépendre du visiteur", async () => {
        const { qb, conditions } = fakeQueryBuilder();
        jest.spyOn(BookList, "createQueryBuilder").mockReturnValue(qb as never);

        await resolver.bookListsForBook("book-1", 6);

        expect(conditions.map((c) => c.sql)).toContain(
            "list.isPrivate = false",
        );
    });
});
