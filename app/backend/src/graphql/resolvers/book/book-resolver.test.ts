import { Book } from "../../../database/entities/book/book";
import { ReadingSession } from "../../../database/entities/user/reading-session";
import { UserActions } from "../../../database/entities/user/user-actions";
import { In } from "typeorm";
import { Category } from "../../../database/entities/category/category";
import { grantXpService } from "../../../services/grind/grant-xp-service";
import {
    makeBook,
    makeCategory,
    makeContext,
    makeImportedBook,
    makeUser,
    stubPersistence,
} from "../../../test/factories";
import { Roles, UserActionType } from "../../../types/types";
import { removeBookQuoteActions } from "../../../services/quotes/quote-feed-action";
import { BooksResolver } from "./book-resolver";
import { BookListItem } from "../../../database/entities/book/book-list-item";
import { syncBookListPublication } from "../../../services/bookLists/book-list-publication";
import { compactBookListPositions } from "../../../services/bookLists/book-list-positions";

jest.mock("../../../database/config/datasource", () => ({
    dataSource: { transaction: jest.fn() },
}));
jest.mock("../../../services/grind/grant-xp-service");
jest.mock("../../../services/quotes/quote-feed-action");
jest.mock("../../../services/bookLists/book-list-publication");
jest.mock("../../../services/bookLists/book-list-positions");

const grantXp = grantXpService as jest.Mock;

const owner = makeUser("owner");
const stranger = makeUser("stranger");
const admin = makeUser("admin", Roles.Admin);

const ownedBook = (overrides: Partial<Book> = {}) =>
    makeBook({ user: owner, ...overrides });

// Risque : un non-propriétaire modifie ou supprime un livre, l'admin perd son
// droit de modification, ou l'XP de complétion est mal accordée.
describe("BooksResolver", () => {
    const resolver = new BooksResolver();

    beforeEach(() => {
        jest.restoreAllMocks();
        stubPersistence(Book);
        jest.spyOn(BookListItem, "find").mockResolvedValue([]);
    });

    describe("updateBook", () => {
        it("limite la recherche aux livres de l'utilisateur quand il n'est pas admin", async () => {
            const findOne = jest.spyOn(Book, "findOne").mockResolvedValue(null);

            await expect(
                resolver.updateBook({ id: "book-1" }, makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 404 });
            expect(findOne).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { id: "book-1", user: { id: "stranger" } },
                }),
            );
        });

        it("permet à un admin de modifier le livre d'un autre utilisateur", async () => {
            const findOne = jest
                .spyOn(Book, "findOne")
                .mockResolvedValue(ownedBook());

            const updated = await resolver.updateBook(
                { id: "book-1", title: "Nouveau titre" },
                makeContext(admin),
            );

            expect(findOne).toHaveBeenCalledWith(
                expect.objectContaining({ where: { id: "book-1" } }),
            );
            expect(updated?.title).toBe("Nouveau titre");
        });

        it("permet à un modérateur de corriger le livre d'un autre utilisateur", async () => {
            const findOne = jest
                .spyOn(Book, "findOne")
                .mockResolvedValue(ownedBook());

            const updated = await resolver.updateBook(
                { id: "book-1", title: "Titre corrigé" },
                makeContext(makeUser("mod", Roles.Moderator)),
            );

            expect(findOne).toHaveBeenCalledWith(
                expect.objectContaining({ where: { id: "book-1" } }),
            );
            expect(updated?.title).toBe("Titre corrigé");
        });

        it("récompense la complétion d'un livre importé avec une clé liée au livre", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(
                ownedBook({ isImported: true, pageCount: 0 }),
            );

            await resolver.updateBook(
                { id: "book-1", pageCount: 120 },
                makeContext(owner),
            );

            expect(grantXp).toHaveBeenCalledWith(
                owner,
                UserActionType.BOOK_COMPLETED,
                expect.objectContaining({ xpKey: "book:book-1" }),
            );
        });

        it("récompense la complétion quand seule la catégorie manquait", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(
                ownedBook({
                    isImported: true,
                    category: makeCategory("Autre"),
                }),
            );
            jest.spyOn(Category, "findOne").mockResolvedValue(
                makeCategory("Roman"),
            );

            await resolver.updateBook(
                { id: "book-1", category: "cat-roman" },
                makeContext(owner),
            );

            expect(grantXp).toHaveBeenCalledWith(
                owner,
                UserActionType.BOOK_COMPLETED,
                expect.objectContaining({ xpKey: "book:book-1" }),
            );
        });

        it("ne récompense rien si le livre reste incomplet", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(
                ownedBook({ isImported: true, pageCount: 0 }),
            );

            await resolver.updateBook(
                { id: "book-1", title: "Autre titre" },
                makeContext(owner),
            );

            expect(grantXp).not.toHaveBeenCalled();
        });
    });

    // Risque : une query qui ne joint pas la catégorie annonce complète une
    // fiche encore en « Autre », et le bandeau disparaît en silence.
    describe("isIncomplete", () => {
        it("lit la catégorie en base quand la query ne l'a pas chargée", async () => {
            const autre = makeCategory("Autre");
            jest.spyOn(Category, "findOne").mockResolvedValue(autre);
            const book = makeImportedBook();
            delete (book as Partial<Book>).category;

            await expect(resolver.isIncomplete(book)).resolves.toBe(true);
        });
    });

    describe("deleteBook", () => {
        it("refuse la suppression par un utilisateur qui n'est pas le propriétaire", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(ownedBook());

            await expect(
                resolver.deleteBook("book-1", makeContext(stranger)),
            ).rejects.toMatchObject({ statusCode: 403 });
            expect(Book.prototype.remove).not.toHaveBeenCalled();
        });

        it.each([
            ["le propriétaire", owner],
            ["un admin", admin],
        ])("autorise la suppression par %s", async (_label, user) => {
            jest.spyOn(Book, "findOne").mockResolvedValue(ownedBook());

            jest.spyOn(ReadingSession, "find").mockResolvedValue([]);

            await resolver.deleteBook("book-1", makeContext(user));

            expect(Book.prototype.remove).toHaveBeenCalledTimes(1);
        });

        it("supprime les actions de note partagée des séances du livre", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(ownedBook());
            jest.spyOn(ReadingSession, "find").mockResolvedValue([
                { id: "s-1" } as ReadingSession,
            ]);
            const del = jest
                .spyOn(UserActions, "delete")
                .mockResolvedValue({ raw: [], affected: 1 });

            await resolver.deleteBook("book-1", makeContext(owner));

            expect(del).toHaveBeenCalledWith({
                type: UserActionType.READING_NOTE_SHARED,
                targetId: In(["s-1"]),
            });
        });

        it("retire du fil les citations partagées du livre", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(ownedBook());
            jest.spyOn(ReadingSession, "find").mockResolvedValue([]);

            await resolver.deleteBook("book-1", makeContext(owner));

            expect(removeBookQuoteActions).toHaveBeenCalledWith("book-1");
        });

        // Risque : un livre supprimé laisse un trou dans l'ordre ou une liste
        // presque vide dans le fil.
        it("resserre et resynchronise les listes qui contenaient le livre", async () => {
            jest.spyOn(Book, "findOne").mockResolvedValue(ownedBook());
            jest.spyOn(ReadingSession, "find").mockResolvedValue([]);
            jest.spyOn(BookListItem, "find").mockResolvedValue([
                { list: { id: "list-7" } } as BookListItem,
            ]);

            await resolver.deleteBook("book-1", makeContext(owner));

            expect(compactBookListPositions).toHaveBeenCalledWith("list-7");
            expect(syncBookListPublication).toHaveBeenCalledWith("list-7");
        });
    });
});
