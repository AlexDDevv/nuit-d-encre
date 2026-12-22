import { FindOptionsWhere, In, IsNull, Not } from "typeorm";
import { LibraryImport } from "../../database/entities/libraryImport/library-import";
import { LibraryImportRow } from "../../database/entities/libraryImport/library-import-row";
import { User } from "../../database/entities/user/user";
import { AppError } from "../../middlewares/error-handler";
import { LibraryImportRowState } from "../../types/library-import";
import { logger } from "../../utils/logger";
import { createImportedBook } from "../books/create-imported-book";
import { googleBooks } from "../books/google-books.service";
import { reportError } from "../monitoring/error-reporting";
import {
    FoundBook,
    ImportCatalogues,
    ISBN_BATCH_SIZE,
    searchNextRows,
} from "./external-search";
import { GoogleBooksImport } from "./google-books-import";
import {
    completeIfDone,
    findAuthorByName,
    importFromCatalogue,
} from "./library-import-service";
import { OpenLibraryImport } from "./open-library-import";

/** Attente quand il n'y a rien à faire ou que les catalogues sont en pause. */
const IDLE_MS = 60 * 1000;
/**
 * Au-delà, ce qui reste est déclaré introuvable : une longue panne ne doit pas
 * empêcher indéfiniment le lecteur de relancer un import.
 */
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;
/** Échecs d'enregistrement d'une fiche avant d'abandonner la ligne. */
const MAX_ATTEMPTS = 5;

const { PENDING, NOT_FOUND } = LibraryImportRowState;

/** Prochaines lignes à chercher, celles qui ont déjà échoué en dernier. */
async function pendingRows(importId: string): Promise<LibraryImportRow[]> {
    const find = (where: FindOptionsWhere<LibraryImportRow>, take: number) =>
        LibraryImportRow.find({
            where: {
                ...where,
                libraryImport: { id: importId },
                state: PENDING,
            },
            order: { attempts: "ASC", position: "ASC" },
            take,
        });
    const groups = await Promise.all([
        find(
            { unknownToOpenLibrary: false, isbn13: Not(IsNull()) },
            ISBN_BATCH_SIZE,
        ),
        find({ unknownToOpenLibrary: false, isbn13: IsNull() }, 1),
        find({ unknownToOpenLibrary: true }, 1),
    ]);
    return groups.flat();
}

/** Crée la fiche d'un livre trouvé ; un doublon est rattaché ensuite. */
async function createBook({ row, details }: FoundBook, user: User) {
    try {
        await createImportedBook({
            isbn13: details.isbn13,
            details,
            user,
            knownAuthor: await findAuthorByName(row.author),
        });
    } catch (error) {
        // Déjà au catalogue (autre lecteur, même titre du même auteur).
        if (error instanceof AppError && error.statusCode === 409) return;
        row.attempts += 1;
        if (row.attempts >= MAX_ATTEMPTS) row.state = NOT_FOUND;
        logger.error(
            { err: error, rowId: row.id },
            "Import : fiche non enregistrée",
        );
        reportError(error);
    }
}

async function saveProgress(rows: LibraryImportRow[]) {
    for (const row of rows) {
        const { state, attempts, unknownToOpenLibrary } = row;
        await LibraryImportRow.update(
            { id: row.id, state: PENDING },
            { state, attempts, unknownToOpenLibrary },
        );
    }
}

/**
 * Avance un import d'une recherche (un lot d'ISBN ou un livre).
 *
 * @returns `false` s'il n'y avait rien à faire pour l'instant.
 */
export async function advanceImport(
    libraryImport: LibraryImport,
    catalogues: ImportCatalogues,
): Promise<boolean> {
    const { user } = libraryImport;

    if (Date.now() - libraryImport.createdAt.getTime() > MAX_AGE_MS) {
        await LibraryImportRow.update(
            { libraryImport: { id: libraryImport.id }, state: PENDING },
            { state: NOT_FOUND },
        );
        return completeIfDone(libraryImport, user);
    }

    const candidates = await pendingRows(libraryImport.id);
    const ids = candidates.map((row) => row.id);
    // Un autre lecteur a pu ajouter ces livres au catalogue entre-temps.
    await importFromCatalogue(libraryImport, user, ids);
    const stillPending = new Set(
        (
            await LibraryImportRow.find({
                select: { id: true },
                where: { id: In(ids), state: PENDING },
            })
        ).map((row) => row.id),
    );
    const rows = candidates.filter((row) => stillPending.has(row.id));

    const failures = () => rows.reduce((sum, row) => sum + row.attempts, 0);
    const failuresBefore = failures();
    const { searched, found } = await searchNextRows(rows, catalogues);
    // Une panne ajoute un échec aux lignes cherchées : sans elle, ça avance.
    if (searched.length > 0 && failures() === failuresBefore) {
        libraryImport.lastProgressAt = new Date();
        await LibraryImport.update(libraryImport.id, {
            lastProgressAt: libraryImport.lastProgressAt,
        });
    }
    for (const book of found) await createBook(book, user);
    await saveProgress(searched);
    await importFromCatalogue(
        libraryImport,
        user,
        found.map(({ row }) => row.id),
    );

    const done = await completeIfDone(libraryImport, user);
    return done || searched.length > 0 || rows.length < candidates.length;
}

let stopped = true;
let wake: () => void = () => {};

function idle(): Promise<void> {
    return new Promise((resolve) => {
        const timer = setTimeout(resolve, IDLE_MS);
        timer.unref();
        wake = () => {
            clearTimeout(timer);
            resolve();
        };
    });
}

async function advanceSafely(
    libraryImport: LibraryImport,
    catalogues: ImportCatalogues,
): Promise<boolean> {
    try {
        return await advanceImport(libraryImport, catalogues);
    } catch (error) {
        logger.error(
            { err: error, importId: libraryImport.id },
            "Import de bibliothèque en échec",
        );
        reportError(error);
        return false;
    }
}

/** Une recherche par import et par tour : un gros import n'en bloque aucun. */
async function runRound(catalogues: ImportCatalogues): Promise<boolean> {
    const imports = await LibraryImport.find({
        where: { finishedAt: IsNull() },
        relations: { user: true },
        order: { createdAt: "ASC" },
    });
    let worked = false;
    for (const libraryImport of imports) {
        if (stopped) return false;
        worked = (await advanceSafely(libraryImport, catalogues)) || worked;
    }
    return worked;
}

async function run(): Promise<void> {
    const catalogues: ImportCatalogues = {
        openLibrary: new OpenLibraryImport(),
        google: googleBooks.hasKey() ? new GoogleBooksImport() : null,
    };
    while (!stopped) {
        let worked = false;
        try {
            worked = await runRound(catalogues);
        } catch (error) {
            logger.error({ err: error }, "Lecture des imports en échec");
            reportError(error);
        }
        if (!worked && !stopped) await idle();
    }
}

/**
 * Lance la recherche des livres importés, dans le processus du back (instance
 * unique, pas de verrou). La file est en base : un redémarrage la reprend.
 */
export function startLibraryImportWorker(): void {
    if (!stopped) return;
    stopped = false;
    void run();
}

/** Un import vient d'arriver : ne pas attendre la fin de la pause. */
export function wakeLibraryImportWorker(): void {
    wake();
}

export function stopLibraryImportWorker(): void {
    stopped = true;
    wake();
}
