import { Book } from "../../../database/entities/book/book";
import { OpenLibraryService } from "../../../services/books/open-library.service";
import { GoogleBooksService } from "../../../services/books/google-books.service";
import { CloudinaryService } from "../../../services/cloudinary.service";
import {
    makeContext,
    makeImportedBook,
    makeUser,
    stubPersistence,
} from "../../../test/factories";
import { Roles } from "../../../types/types";
import { BookSearchResolver } from "./book-search-resolver";

jest.mock("../../../database/config/datasource", () => ({
    dataSource: { transaction: jest.fn() },
}));

const owner = makeUser("owner");
const stranger = makeUser("stranger");
const admin = makeUser("admin", Roles.Admin);

const ISBN = "9782253140870";
const GOOGLE_COVER = "https://books.google.com/cover.jpg";
const CLOUDINARY_COVER = "https://res.cloudinary.com/books/cover.jpg";

/** Livre importé sans couverture, ajouté par `owner`. */
const coverlessBook = (overrides: Partial<Book> = {}) =>
    makeImportedBook({ isbn13: ISBN, user: owner, ...overrides });

// Risque : un lecteur change la couverture du livre d'un autre, ou l'action
// consomme les quotas externes et Cloudinary sur un livre qui a déjà sa
// couverture.
describe("findBookCover", () => {
    const resolver = new BookSearchResolver();
    let openLibrary: jest.SpyInstance;
    let upload: jest.SpyInstance;

    beforeEach(() => {
        jest.restoreAllMocks();
        stubPersistence(Book);
        openLibrary = jest
            .spyOn(OpenLibraryService.prototype, "findByIsbn")
            .mockResolvedValue({
                title: "L'Écume des jours",
                isbn13: ISBN,
                isInDatabase: false,
            });
        jest.spyOn(
            GoogleBooksService.prototype,
            "findByIsbn",
        ).mockResolvedValue({
            title: "L'Écume des jours",
            isbn13: ISBN,
            coverUrl: GOOGLE_COVER,
            isInDatabase: false,
        });
        upload = jest
            .spyOn(CloudinaryService.prototype, "uploadFromUrl")
            .mockResolvedValue(CLOUDINARY_COVER);
    });

    it("refuse un visiteur", async () => {
        jest.spyOn(Book, "findOne").mockResolvedValue(coverlessBook());

        await expect(
            resolver.findBookCover("book-1", makeContext(null)),
        ).rejects.toMatchObject({ statusCode: 401 });
    });

    it("refuse un lecteur qui n'a pas importé le livre, sans interroger les sources", async () => {
        jest.spyOn(Book, "findOne").mockResolvedValue(coverlessBook());

        await expect(
            resolver.findBookCover("book-1", makeContext(stranger)),
        ).rejects.toMatchObject({ statusCode: 403 });
        expect(openLibrary).not.toHaveBeenCalled();
    });

    it("pose la couverture trouvée par l'une des sources pour le propriétaire", async () => {
        jest.spyOn(Book, "findOne").mockResolvedValue(coverlessBook());

        const book = await resolver.findBookCover("book-1", makeContext(owner));

        expect(upload).toHaveBeenCalledWith(GOOGLE_COVER, "books");
        expect(book.coverUrl).toBe(CLOUDINARY_COVER);
    });

    it("laisse l'admin chercher la couverture du livre d'un autre", async () => {
        jest.spyOn(Book, "findOne").mockResolvedValue(coverlessBook());

        const book = await resolver.findBookCover("book-1", makeContext(admin));

        expect(book.coverUrl).toBe(CLOUDINARY_COVER);
    });

    it("refuse un livre qui a déjà une couverture, sans interroger les sources", async () => {
        jest.spyOn(Book, "findOne").mockResolvedValue(
            coverlessBook({ coverUrl: "https://res.cloudinary.com/old.jpg" }),
        );

        await expect(
            resolver.findBookCover("book-1", makeContext(owner)),
        ).rejects.toMatchObject({ statusCode: 409 });
        expect(openLibrary).not.toHaveBeenCalled();
    });

    it("signale qu'aucune couverture n'a été trouvée quand l'envoi échoue", async () => {
        jest.spyOn(Book, "findOne").mockResolvedValue(coverlessBook());
        upload.mockResolvedValue(null);

        await expect(
            resolver.findBookCover("book-1", makeContext(owner)),
        ).rejects.toMatchObject({ statusCode: 404 });
    });
});
