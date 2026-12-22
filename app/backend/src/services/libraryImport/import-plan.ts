import { LibraryImport } from "../../database/entities/libraryImport/library-import";
import { Book } from "../../database/entities/book/book";
import { LibraryImportRow } from "../../database/entities/libraryImport/library-import-row";
import { LibraryImportBookInput } from "../../graphql/inputs/create/libraryImport/import-library-input";
import { LibraryImportRowState } from "../../types/library-import";
import { ReadingStatus } from "../../types/types";
import { workKey } from "../books/external-book-search";

/** Ligne d'import et livre du catalogue qui lui correspond. */
export interface ImportMatch {
    row: LibraryImportRow;
    book: Book;
}

interface ImportPlanOptions {
    matches: ImportMatch[];
    ownedBookIds: ReadonlySet<string>;
    reviewedBookIds: ReadonlySet<string>;
    includeRatings: boolean;
}

export interface ImportPlan {
    added: ImportMatch[];
    /** Déjà dans la bibliothèque : rien n'y est changé. */
    alreadyThere: ImportMatch[];
    /** Livres ajoutés dont la note devient une critique sans texte. */
    rated: ImportMatch[];
}

/**
 * Ligne à enregistrer. Un livre lu sans date le reste : lui donner celle du
 * jour, comme à un ajout ordinaire, compterait des lectures anciennes dans le
 * défi de l'année. Une date future (fuseau du lecteur) est ignorée.
 */
export function toImportRow(
    input: LibraryImportBookInput,
    position: number,
    today: string,
): LibraryImportRow {
    const pastDay = (day?: string | null) => (day && day <= today ? day : null);
    return Object.assign(new LibraryImportRow(), {
        position,
        title: input.title.trim(),
        author: input.author.trim(),
        isbn13: input.isbn13 ?? null,
        status: input.status,
        finishedAt:
            input.status === ReadingStatus.READ
                ? pastDay(input.finishedAt)
                : null,
        addedOn: pastDay(input.addedOn),
        rating: input.rating ?? null,
        pageCount: input.pageCount ?? null,
        publisher: input.publisher?.trim() || null,
        publishedYear: input.publishedYear ?? null,
        state: LibraryImportRowState.PENDING,
        unknownToOpenLibrary: false,
        attempts: 0,
    });
}

/**
 * Rapproche les lignes des livres du catalogue : par ISBN, sinon par titre et
 * auteur identiques aux accents, à la casse et à la ponctuation près (autre
 * édition, ou fichier sans ISBN). Jamais par ressemblance. `author` doit être
 * chargé.
 */
export function matchCatalogue(
    rows: LibraryImportRow[],
    books: Book[],
): ImportMatch[] {
    const byIsbn = new Map(books.map((book) => [book.isbn13, book]));
    const byWork = new Map(
        books.map((book) => [
            workKey({
                title: book.title,
                author: `${book.author.firstname} ${book.author.lastname}`,
            }),
            book,
        ]),
    );
    return rows.flatMap((row) => {
        const book =
            (row.isbn13 && byIsbn.get(row.isbn13)) || byWork.get(workKey(row));
        return book ? [{ row, book }] : [];
    });
}

/**
 * Ce qu'un import écrit : jamais sur une entrée de bibliothèque ni une
 * critique existante, et une seule fois par livre du catalogue.
 */
export function planImport({
    matches,
    ownedBookIds,
    reviewedBookIds,
    includeRatings,
}: ImportPlanOptions): ImportPlan {
    const seen = new Set(ownedBookIds);
    const plan: ImportPlan = { added: [], alreadyThere: [], rated: [] };
    for (const match of matches) {
        const { row, book } = match;
        if (seen.has(book.id)) {
            plan.alreadyThere.push(match);
            continue;
        }
        seen.add(book.id);
        plan.added.push(match);
        if (includeRatings && row.rating && !reviewedBookIds.has(book.id))
            plan.rated.push(match);
    }
    return plan;
}

/**
 * Date d'une note reprise : le jour de la lecture, sinon celui de l'ajout chez
 * Goodreads. Datée du jour, elle passerait pour une critique de l'année.
 */
export function ratingDate(row: LibraryImportRow, now: Date): Date {
    const day = row.finishedAt ?? row.addedOn;
    return day ? new Date(`${day}T12:00:00Z`) : now;
}

/** Sans réponse d'un catalogue depuis ce délai, la recherche est en pause. */
const PAUSE_AFTER_MS = 5 * 60 * 1000;

/** Vrai quand l'import attend un catalogue en panne ou au quota épuisé. */
export function isImportPaused(
    {
        createdAt,
        lastProgressAt,
        finishedAt,
    }: Pick<LibraryImport, "createdAt" | "lastProgressAt" | "finishedAt">,
    now: Date,
): boolean {
    if (finishedAt) return false;
    const lastSign = lastProgressAt ?? createdAt;
    return now.getTime() - lastSign.getTime() > PAUSE_AFTER_MS;
}
