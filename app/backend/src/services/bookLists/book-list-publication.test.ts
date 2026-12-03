import { BookList } from "../../database/entities/book/book-list";
import { BookListItem } from "../../database/entities/book/book-list-item";
import { UserActions } from "../../database/entities/user/user-actions";
import { makeUser } from "../../test/factories";
import { UserActionType } from "../../types/types";
import { grantXpService } from "../grind/grant-xp-service";
import {
    removeBookListSharedAction,
    syncBookListPublication,
} from "./book-list-publication";

jest.mock("../grind/grant-xp-service", () => ({
    grantXpService: jest.fn(),
}));

const grantXp = grantXpService as jest.MockedFunction<typeof grantXpService>;
const owner = makeUser("owner");
const where = { type: UserActionType.BOOK_LIST_SHARED, targetId: "list-1" };

const makeList = (isPrivate: boolean) =>
    Object.assign(new BookList(), {
        id: "list-1",
        name: "Polars nordiques",
        isPrivate,
        user: owner,
    });

const makeItems = (count: number) =>
    Array.from({ length: count }, (_, i) =>
        Object.assign(new BookListItem(), {
            id: `item-${i}`,
            position: i,
            book: { id: `book-${i}`, title: `Livre ${i}` },
        }),
    );

// Risque : le fil montre une liste privée ou presque vide, ou l'XP de
// publication est rejouée.
describe("syncBookListPublication", () => {
    let saved: UserActions[];
    let deleteSpy: jest.SpyInstance;

    const setup = (list: BookList | null, count: number) => {
        jest.spyOn(BookList, "findOne").mockResolvedValue(list);
        jest.spyOn(BookListItem, "count").mockResolvedValue(count);
        jest.spyOn(BookListItem, "find").mockResolvedValue(
            makeItems(Math.min(count, 3)),
        );
    };

    beforeEach(() => {
        jest.restoreAllMocks();
        grantXp.mockReset();
        saved = [];
        jest.spyOn(UserActions.prototype, "save").mockImplementation(
            async function (this: UserActions) {
                saved.push(this);
                return this;
            },
        );
        jest.spyOn(BookList.prototype, "save").mockImplementation(
            async function (this: BookList) {
                return this;
            },
        );
        deleteSpy = jest
            .spyOn(UserActions, "delete")
            .mockResolvedValue({ raw: [], affected: 1 });
    });

    it("publie une liste publique de 3 livres et accorde l'XP de première liste", async () => {
        setup(makeList(false), 3);
        jest.spyOn(UserActions, "findOne").mockResolvedValue(null);
        grantXp.mockResolvedValue(true);

        const xp = await syncBookListPublication("list-1");

        expect(saved).toHaveLength(1);
        expect(saved[0].type).toBe(UserActionType.BOOK_LIST_SHARED);
        expect(saved[0].xp).toBe(0);
        expect(saved[0].targetId).toBe("list-1");
        expect(JSON.parse(saved[0].metadata!)).toEqual({
            name: "Polars nordiques",
            itemCount: 3,
            books: [
                { id: "book-0", title: "Livre 0" },
                { id: "book-1", title: "Livre 1" },
                { id: "book-2", title: "Livre 2" },
            ],
        });
        expect(grantXp).toHaveBeenCalledWith(
            owner,
            UserActionType.BOOK_LIST_PUBLISHED,
            expect.objectContaining({ xpKey: "first-public-list" }),
        );
        expect(xp).toBe(20);
    });

    it("ne publie pas une liste publique de 2 livres et retire l'action", async () => {
        setup(makeList(false), 2);

        const xp = await syncBookListPublication("list-1");

        expect(saved).toHaveLength(0);
        expect(deleteSpy).toHaveBeenCalledWith(where);
        expect(grantXp).not.toHaveBeenCalled();
        expect(xp).toBe(0);
    });

    it("retire du fil une liste devenue privée, sans XP", async () => {
        setup(makeList(true), 5);

        const xp = await syncBookListPublication("list-1");

        expect(saved).toHaveLength(0);
        expect(deleteSpy).toHaveBeenCalledWith(where);
        expect(grantXp).not.toHaveBeenCalled();
        expect(xp).toBe(0);
    });

    it("met à jour l'action existante sans changer sa date ni redonner d'XP", async () => {
        setup(makeList(false), 4);
        const createdAt = new Date("2026-11-01T10:00:00Z");
        const existing = Object.assign(new UserActions(), {
            id: "action-1",
            createdAt,
        });
        jest.spyOn(UserActions, "findOne").mockResolvedValue(existing);
        grantXp.mockResolvedValue(false);

        const xp = await syncBookListPublication("list-1");

        expect(saved).toEqual([existing]);
        expect(JSON.parse(existing.metadata!).itemCount).toBe(4);
        expect(existing.createdAt).toBe(createdAt);
        expect(xp).toBe(0);
    });

    it("republiée, l'annonce garde la date de la première publication", async () => {
        const publishedAt = new Date("2026-10-01T08:00:00Z");
        setup(Object.assign(makeList(false), { publishedAt }), 3);
        jest.spyOn(UserActions, "findOne").mockResolvedValue(null);
        grantXp.mockResolvedValue(false);

        await syncBookListPublication("list-1");

        expect(saved[0].createdAt).toEqual(publishedAt);
    });

    it("note la date de première publication d'une liste jamais annoncée", async () => {
        const list = makeList(false);
        setup(list, 3);
        jest.spyOn(UserActions, "findOne").mockResolvedValue(null);
        grantXp.mockResolvedValue(true);

        await syncBookListPublication("list-1");

        expect(list.publishedAt).toBeInstanceOf(Date);
        expect(saved[0].createdAt).toEqual(list.publishedAt);
    });

    it("retire l'action d'une liste disparue", async () => {
        setup(null, 0);

        expect(await syncBookListPublication("list-1")).toBe(0);
        expect(deleteSpy).toHaveBeenCalledWith(where);
    });
});

// Risque : une liste supprimée reste annoncée dans le fil.
describe("removeBookListSharedAction", () => {
    it("supprime l'action de la liste", async () => {
        const deleteSpy = jest
            .spyOn(UserActions, "delete")
            .mockResolvedValue({ raw: [], affected: 1 });

        await removeBookListSharedAction("list-1");

        expect(deleteSpy).toHaveBeenCalledWith(where);
    });
});
