import { Author } from "../../database/entities/author/author";
import { Book } from "../../database/entities/book/book";
import { Category } from "../../database/entities/category/category";
import { User } from "../../database/entities/user/user";
import { BookSearchResult } from "../../graphql/types/book-search-result";
import { AppError } from "../../middlewares/error-handler";
import { getOrCreateAuthorByFullName } from "../../utils/author-factory";
import { CloudinaryService } from "../cloudinary.service";
import { guessCategory } from "./guess-category";
import { importAuthorName } from "./import-author";
import {
    FALLBACK_CATEGORY_NAME,
    IMPORTED_SUMMARY_PLACEHOLDER,
} from "./imported-book";

const UNIQUE_VIOLATION = "23505";
/** Tailles des colonnes : une source peut les dépasser. */
const SUMMARY_MAX_LENGTH = 5000;
const PUBLISHER_MAX_LENGTH = 255;

const cloudinaryService = new CloudinaryService();

/** Image d'une source copiée sur Cloudinary ; null si absente ou refusée. */
export async function uploadBookCover(
    sourceUrl?: string,
): Promise<string | null> {
    if (!sourceUrl) return null;
    return cloudinaryService.uploadFromUrl(sourceUrl, "books");
}

/** Genre déduit des catalogues, « Autre » au moindre doute. */
async function importCategory(subjects: string[]): Promise<Category> {
    const categories = await Category.find({ order: { name: "ASC" } });
    const found =
        guessCategory(subjects, categories) ??
        categories.find(({ name }) => name === FALLBACK_CATEGORY_NAME);
    if (found) return found;
    return Category.create({ name: FALLBACK_CATEGORY_NAME }).save();
}

interface ImportedBookInput {
    isbn13: string;
    /** Fiche trouvée dans les catalogues externes. */
    details: BookSearchResult;
    /** Lecteur qui importe : propriétaire de la fiche. */
    user: User;
    /** Auteur saisi, utilisé seulement si `details` n'en a pas. */
    typedAuthor?: string | null;
    /** Auteur du catalogue déjà identifié : son nom n'est plus cherché. */
    knownAuthor?: Author | null;
}

/**
 * Enregistre un livre venu d'un catalogue externe, avec sa couverture, son
 * auteur et sa catégorie. N'accorde aucune XP : c'est à l'appelant de décider.
 *
 * @throws AppError 400 sans auteur, 409 si l'ISBN ou ce titre du même auteur
 * est déjà au catalogue.
 */
export async function createImportedBook({
    isbn13,
    details,
    user,
    typedAuthor,
    knownAuthor,
}: ImportedBookInput): Promise<Book> {
    // Avant tout envoi de couverture : un import sans auteur est refusé.
    const authorName = importAuthorName(details.author, typedAuthor);

    const coverUrl = (await uploadBookCover(details.coverUrl)) ?? undefined;
    const author =
        knownAuthor ?? (await getOrCreateAuthorByFullName(authorName, user));
    const category = await importCategory(details.subjects ?? []);

    const book = Book.create({
        title: details.title,
        summary:
            details.description?.slice(0, SUMMARY_MAX_LENGTH) ??
            IMPORTED_SUMMARY_PLACEHOLDER,
        isbn13,
        pageCount: details.pageCount ?? 0,
        publishedYear: details.year ?? 0,
        language: details.language ?? "fr",
        publisher:
            details.publisher?.slice(0, PUBLISHER_MAX_LENGTH) ?? "Inconnu",
        // Les sources ne donnent pas le format de façon fiable : le lecteur
        // le choisit en complétant la fiche.
        format: null,
        coverUrl,
        author,
        category,
        user,
        isImported: true,
    });

    try {
        return await book.save();
    } catch (error) {
        const { code, detail } = error as { code?: string; detail?: string };
        if (code !== UNIQUE_VIOLATION) {
            throw new AppError(
                "Erreur lors de l'import du livre",
                500,
                "InternalServerError",
            );
        }
        throw new AppError(
            detail?.includes("title")
                ? "Un livre de cet auteur porte déjà ce titre"
                : "Ce livre est déjà dans la bibliothèque",
            409,
            "ConflictError",
        );
    }
}
