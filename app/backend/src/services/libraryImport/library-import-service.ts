import { EntityManager, In, IsNull, MoreThan } from "typeorm";
import { dataSource } from "../../database/config/datasource";
import { Author } from "../../database/entities/author/author";
import { Book } from "../../database/entities/book/book";
import { BookReview } from "../../database/entities/book/bookReview";
import { LibraryImport } from "../../database/entities/libraryImport/library-import";
import { LibraryImportRow } from "../../database/entities/libraryImport/library-import-row";
import { User } from "../../database/entities/user/user";
import { UserBook } from "../../database/entities/user/user-book";
import { XpGrant } from "../../database/entities/user/xp-grant";
import { ImportLibraryInput } from "../../graphql/inputs/create/libraryImport/import-library-input";
import { AppError } from "../../middlewares/error-handler";
import { LibraryImportRowState } from "../../types/library-import";
import { ReadingStatus, UserActionType } from "../../types/types";
import { parisToday } from "../../utils/paris-date";
import { xpKeys } from "../../utils/xp-keys";
import { checkReadingGoal } from "../gamification/reading-goal-service";
import { grantXpService } from "../grind/grant-xp-service";
import {
    ImportMatch,
    ImportPlan,
    matchCatalogue,
    planImport,
    ratingDate,
    toImportRow,
} from "./import-plan";

export const LIBRARY_IMPORTS_PER_DAY = 3;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Lignes par requête : PostgreSQL borne le nombre de paramètres. */
const CHUNK_SIZE = 500;

/** Titre sans accents, casse ni ponctuation, côté SQL (voir `workKey`). */
const looseSql = (expression: string) =>
    `btrim(regexp_replace(immutable_unaccent(lower(${expression})), '[^[:alnum:]]+', ' ', 'g'))`;

/** Verrouille le lecteur : ses imports passent l'un après l'autre. */
async function lockReader(manager: EntityManager, userId: string) {
    await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: "pessimistic_write" },
    });
}

/**
 * Enregistre un import et ses lignes, à traiter ensuite.
 *
 * @throws AppError 409 si un import est en cours, 429 au-delà de la limite
 * quotidienne.
 */
export async function createLibraryImport(
    user: User,
    input: ImportLibraryInput,
): Promise<LibraryImport> {
    return dataSource.transaction(async (manager) => {
        await lockReader(manager, user.id);

        const running = await manager.exists(LibraryImport, {
            where: { user: { id: user.id }, finishedAt: IsNull() },
        });
        if (running) throw new AppError("Un import est déjà en cours", 409);

        const lastDay = await manager.count(LibraryImport, {
            where: {
                user: { id: user.id },
                createdAt: MoreThan(new Date(Date.now() - DAY_MS)),
            },
        });
        if (lastDay >= LIBRARY_IMPORTS_PER_DAY)
            throw new AppError(
                `${LIBRARY_IMPORTS_PER_DAY} imports par jour au plus`,
                429,
            );

        const libraryImport = new LibraryImport();
        libraryImport.user = user;
        libraryImport.includeRatings = input.includeRatings;
        await manager.save(libraryImport);

        const today = parisToday();
        const rows = input.books.map((book, position) =>
            Object.assign(toImportRow(book, position, today), {
                libraryImport,
            }),
        );
        await manager.save(rows, { chunk: CHUNK_SIZE });
        return libraryImport;
    });
}

/** Livres du catalogue de même ISBN ou de même titre que ces lignes. */
async function findCandidates(
    manager: EntityManager,
    rows: LibraryImportRow[],
): Promise<Book[]> {
    return manager
        .createQueryBuilder(Book, "book")
        .innerJoinAndSelect("book.author", "author")
        .where("book.isbn13 = ANY(:isbns)", {
            isbns: rows.flatMap((row) => row.isbn13 ?? []),
        })
        .orWhere(
            `${looseSql("book.title")} IN (SELECT ${looseSql("t")} FROM unnest(CAST(:titles AS text[])) AS t)`,
            { titles: rows.map((row) => row.title) },
        )
        .orderBy("book.id", "ASC")
        .getMany();
}

/**
 * Marque les XP d'ajout, de lecture et de critique comme déjà accordées, sans
 * en donner : l'import a son forfait, et retirer puis rajouter un livre
 * importé ne rapporte rien. Un livre importé « à lire » pourra encore
 * rapporter une fois terminé.
 */
function silentGrants(user: User, plan: ImportPlan) {
    const grant = (type: UserActionType, { book }: ImportMatch) => ({
        user,
        type,
        xpKey: xpKeys.book(book.id),
    });
    return [
        ...plan.added.map((match) =>
            grant(UserActionType.BOOK_ADDED_TO_LIBRARY, match),
        ),
        ...plan.added
            .filter(({ row }) => row.status === ReadingStatus.READ)
            .map((match) => grant(UserActionType.BOOK_FINISHED, match)),
        ...plan.rated.map((match) =>
            grant(UserActionType.REVIEW_CREATED, match),
        ),
    ];
}

async function insertChunked<T extends object>(
    values: T[],
    insert: (chunk: T[]) => Promise<unknown>,
) {
    for (let i = 0; i < values.length; i += CHUNK_SIZE)
        await insert(values.slice(i, i + CHUNK_SIZE));
}

async function markRows(
    manager: EntityManager,
    matches: ImportMatch[],
    state: LibraryImportRowState,
) {
    if (matches.length === 0) return;
    await manager.query(
        `UPDATE "library_import_row" AS r
         SET "state" = $3, "bookId" = m."bookId"
         FROM unnest($1::uuid[], $2::uuid[]) AS m("rowId", "bookId")
         WHERE r."id" = m."rowId"`,
        [
            matches.map(({ row }) => row.id),
            matches.map(({ book }) => book.id),
            state,
        ],
    );
}

/** Range les livres trouvés dans la bibliothèque et marque leurs lignes. */
async function applyMatches(
    manager: EntityManager,
    libraryImport: LibraryImport,
    user: User,
    matches: ImportMatch[],
) {
    if (matches.length === 0) return;
    const mine = {
        user: { id: user.id },
        book: { id: In(matches.map(({ book }) => book.id)) },
    };
    const owned = await manager.find(UserBook, {
        where: mine,
        relations: { book: true },
    });
    const reviewed = await manager.find(BookReview, {
        where: mine,
        relations: { book: true },
    });
    const plan = planImport({
        matches,
        ownedBookIds: new Set(owned.map(({ book }) => book.id)),
        reviewedBookIds: new Set(reviewed.map(({ book }) => book.id)),
        includeRatings: libraryImport.includeRatings,
    });

    const now = new Date();
    await insertChunked(plan.added, (chunk) =>
        manager.insert(
            UserBook,
            chunk.map(({ row, book }) => ({
                user,
                book,
                status: row.status,
                finishedAt: row.finishedAt,
            })),
        ),
    );
    await insertChunked(plan.rated, (chunk) =>
        manager.insert(
            BookReview,
            chunk.map(({ row, book }) => ({
                user,
                book,
                rating: row.rating!,
                createdAt: ratingDate(row, now),
                updatedAt: ratingDate(row, now),
            })),
        ),
    );
    await insertChunked(silentGrants(user, plan), (chunk) =>
        manager
            .createQueryBuilder()
            .insert()
            .into(XpGrant)
            .values(chunk)
            .orIgnore()
            .execute(),
    );
    await markRows(manager, plan.added, LibraryImportRowState.ADDED);
    await markRows(
        manager,
        plan.alreadyThere,
        LibraryImportRowState.ALREADY_THERE,
    );
}

/** Auteur du catalogue de même nom, à la ponctuation et aux accents près. */
export async function findAuthorByName(name: string): Promise<Author | null> {
    return Author.createQueryBuilder("author")
        .where(
            `${looseSql("author.firstname || ' ' || author.lastname")} = ${looseSql(":name")}`,
            { name },
        )
        .orderBy("author.id", "ASC")
        .getOne();
}

/**
 * Traite les lignes en attente (toutes, ou seulement `rowIds`) dont le livre
 * est déjà au catalogue. Tout ou rien : relancé après un échec, il reprend les
 * lignes restées en attente.
 */
export async function importFromCatalogue(
    libraryImport: LibraryImport,
    user: User,
    rowIds?: string[],
): Promise<void> {
    await dataSource.transaction(async (manager) => {
        await lockReader(manager, user.id);
        const rows = await manager.find(LibraryImportRow, {
            where: {
                libraryImport: { id: libraryImport.id },
                state: LibraryImportRowState.PENDING,
                ...(rowIds && { id: In(rowIds) }),
            },
            order: { position: "ASC" },
        });
        if (rows.length === 0) return;
        const candidates = await findCandidates(manager, rows);
        await applyMatches(
            manager,
            libraryImport,
            user,
            matchCatalogue(rows, candidates),
        );
    });
}

/**
 * Clôt l'import s'il ne reste aucun livre à chercher : forfait d'XP si au
 * moins un livre a été ajouté, puis défi de l'année. L'import n'est marqué
 * fini qu'ensuite, pour qu'un arrêt entre les deux ne fasse pas perdre l'XP
 * (déjà dédupliquée).
 *
 * @returns `true` si l'import est terminé.
 */
export async function completeIfDone(
    libraryImport: LibraryImport,
    user: User,
): Promise<boolean> {
    const countRows = (state: LibraryImportRowState) =>
        LibraryImportRow.countBy({
            libraryImport: { id: libraryImport.id },
            state,
        });

    if ((await countRows(LibraryImportRowState.PENDING)) > 0) return false;

    if ((await countRows(LibraryImportRowState.ADDED)) > 0) {
        libraryImport.xpGranted = await grantXpService(
            user,
            UserActionType.LIBRARY_IMPORTED,
            { xpKey: xpKeys.libraryImport(), targetId: libraryImport.id },
        );
        await checkReadingGoal(user);
    }

    libraryImport.finishedAt = new Date();
    await libraryImport.save();
    return true;
}
