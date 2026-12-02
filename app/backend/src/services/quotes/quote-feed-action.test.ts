import { In } from "typeorm";
import { Quote } from "../../database/entities/book/quote";
import { UserActions } from "../../database/entities/user/user-actions";
import { makeUser } from "../../test/factories";
import { UserActionType } from "../../types/types";
import {
    removeBookQuoteActions,
    removeQuoteSharedAction,
    syncQuoteSharedAction,
} from "./quote-feed-action";

const user = makeUser("reader");
const book = { id: "book-1", title: "Les Misérables" };
const quote = (isPrivate: boolean, text = "Il dort.") => ({
    id: "quote-1",
    text,
    page: 42,
    isPrivate,
    hasSpoiler: true,
});
const where = { type: UserActionType.QUOTE_SHARED, targetId: "quote-1" };

// Risque : le fil montre une citation privée, ou garde l'ancien texte après
// modification.
describe("syncQuoteSharedAction", () => {
    let saved: UserActions[];
    let deleteSpy: jest.SpyInstance;

    beforeEach(() => {
        jest.restoreAllMocks();
        saved = [];
        jest.spyOn(UserActions.prototype, "save").mockImplementation(
            async function (this: UserActions) {
                saved.push(this);
                return this;
            },
        );
        deleteSpy = jest
            .spyOn(UserActions, "delete")
            .mockResolvedValue({ raw: [], affected: 1 });
    });

    it("publie une citation publique dans le fil avec son texte", async () => {
        jest.spyOn(UserActions, "findOne").mockResolvedValue(null);

        await syncQuoteSharedAction(quote(false), user, book);

        expect(saved).toHaveLength(1);
        expect(saved[0].type).toBe(UserActionType.QUOTE_SHARED);
        expect(saved[0].xp).toBe(0);
        expect(saved[0].targetId).toBe("quote-1");
        expect(JSON.parse(saved[0].metadata!)).toEqual({
            bookId: "book-1",
            title: "Les Misérables",
            page: 42,
            text: "Il dort.",
            hasSpoiler: true,
        });
    });

    it("met à jour l'action existante quand le texte change", async () => {
        const existing = new UserActions();
        jest.spyOn(UserActions, "findOne").mockResolvedValue(existing);

        await syncQuoteSharedAction(quote(false, "Nouveau texte"), user, book);

        expect(saved).toEqual([existing]);
        expect(JSON.parse(existing.metadata!).text).toBe("Nouveau texte");
    });

    it("retire l'action quand la citation devient privée", async () => {
        jest.spyOn(UserActions, "findOne").mockResolvedValue(new UserActions());

        await syncQuoteSharedAction(quote(true), user, book);

        expect(deleteSpy).toHaveBeenCalledWith(where);
        expect(saved).toHaveLength(0);
    });

    it("retire l'action d'une citation supprimée", async () => {
        await removeQuoteSharedAction("quote-1");
        expect(deleteSpy).toHaveBeenCalledWith(where);
    });
});

// Risque : le fil garde les citations d'un livre supprimé (lien mort, texte
// orphelin).
describe("removeBookQuoteActions", () => {
    it("retire du fil les actions des citations du livre", async () => {
        jest.spyOn(Quote, "find").mockResolvedValue([
            { id: "q-1" } as Quote,
            { id: "q-2" } as Quote,
        ]);
        const del = jest
            .spyOn(UserActions, "delete")
            .mockResolvedValue({ raw: [], affected: 2 });

        await removeBookQuoteActions("book-1");

        expect(Quote.find).toHaveBeenCalledWith(
            expect.objectContaining({ where: { book: { id: "book-1" } } }),
        );
        expect(del).toHaveBeenCalledWith({
            type: UserActionType.QUOTE_SHARED,
            targetId: In(["q-1", "q-2"]),
        });
    });
});
