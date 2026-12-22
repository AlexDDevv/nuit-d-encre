import {
    Arg,
    Authorized,
    Ctx,
    FieldResolver,
    Mutation,
    Query,
    Resolver,
    Root,
} from "type-graphql";
import { LibraryImport } from "../../../database/entities/libraryImport/library-import";
import { LibraryImportProgress } from "../../../database/entities/libraryImport/library-import-progress";
import { LibraryImportRow } from "../../../database/entities/libraryImport/library-import-row";
import { XpGrant } from "../../../database/entities/user/xp-grant";
import { isImportPaused } from "../../../services/libraryImport/import-plan";
import {
    completeIfDone,
    createLibraryImport,
    importFromCatalogue,
} from "../../../services/libraryImport/library-import-service";
import { wakeLibraryImportWorker } from "../../../services/libraryImport/library-import-worker";
import { reportError } from "../../../services/monitoring/error-reporting";
import { LibraryImportRowState } from "../../../types/library-import";
import { Context, UserActionType } from "../../../types/types";
import { requireUser } from "../../../utils/current-user";
import { logger } from "../../../utils/logger";
import { xpKeys } from "../../../utils/xp-keys";
import { ImportLibraryInput } from "../../inputs/create/libraryImport/import-library-input";

/**
 * Import de bibliothèque (Goodreads). Un lecteur ne lit que le sien : aucune
 * query ne prend d'id d'import.
 */
@Resolver(() => LibraryImport)
export class LibraryImportResolver {
    /**
     * Lance un import : les livres déjà au catalogue sont ajoutés aussitôt,
     * les autres restent à chercher.
     */
    @Authorized()
    @Mutation(() => LibraryImport)
    async importLibrary(
        @Arg("data", () => ImportLibraryInput) data: ImportLibraryInput,
        @Ctx() context: Context,
    ): Promise<LibraryImport> {
        const user = await requireUser(context);
        const libraryImport = await createLibraryImport(user, data);
        try {
            await importFromCatalogue(libraryImport, user);
            await completeIfDone(libraryImport, user);
        } catch (error) {
            // Les lignes sont enregistrées : l'import reprendra plus tard.
            logger.error(
                { err: error, importId: libraryImport.id },
                "Import de bibliothèque interrompu",
            );
            reportError(error);
        }
        wakeLibraryImportWorker();
        return libraryImport;
    }

    /** Mon dernier import, en cours ou terminé ; null si je n'en ai aucun. */
    @Authorized()
    @Query(() => LibraryImport, { nullable: true })
    async myLatestLibraryImport(
        @Ctx() context: Context,
    ): Promise<LibraryImport | null> {
        const user = await requireUser(context);
        return LibraryImport.findOne({
            where: { user: { id: user.id } },
            order: { createdAt: "DESC", id: "ASC" },
        });
    }

    /**
     * Mon prochain import peut encore rapporter le forfait d'XP. Lu dans
     * `xp_grant` : les anciens imports sont purgés, et un import sans livre
     * ajouté ne le consomme pas.
     */
    @Authorized()
    @Query(() => Boolean)
    async isLibraryImportRewardDue(@Ctx() context: Context): Promise<boolean> {
        const user = await requireUser(context);
        const isGranted = await XpGrant.existsBy({
            user: { id: user.id },
            type: UserActionType.LIBRARY_IMPORTED,
            xpKey: xpKeys.libraryImport(),
        });
        return !isGranted;
    }

    @FieldResolver(() => LibraryImportProgress)
    async progress(
        @Root() libraryImport: LibraryImport,
    ): Promise<LibraryImportProgress> {
        const rows: { state: LibraryImportRowState; count: string }[] =
            await LibraryImportRow.createQueryBuilder("row")
                .select("row.state", "state")
                .addSelect("COUNT(*)", "count")
                .where("row.libraryImportId = :id", { id: libraryImport.id })
                .groupBy("row.state")
                .getRawMany();
        const countOf = (state: LibraryImportRowState) =>
            Number(rows.find((row) => row.state === state)?.count ?? 0);
        return {
            total: rows.reduce((sum, row) => sum + Number(row.count), 0),
            pending: countOf(LibraryImportRowState.PENDING),
            added: countOf(LibraryImportRowState.ADDED),
            alreadyThere: countOf(LibraryImportRowState.ALREADY_THERE),
            notFound: countOf(LibraryImportRowState.NOT_FOUND),
        };
    }

    /** Recherche à l'arrêt : un catalogue tarde à répondre, elle reprendra. */
    @FieldResolver(() => Boolean)
    isPaused(@Root() libraryImport: LibraryImport): boolean {
        return isImportPaused(libraryImport, new Date());
    }

    /** Livres introuvables, dans l'ordre du fichier (2 000 au plus, sa borne). */
    @FieldResolver(() => [LibraryImportRow])
    async missingBooks(
        @Root() libraryImport: LibraryImport,
    ): Promise<LibraryImportRow[]> {
        return LibraryImportRow.find({
            where: {
                libraryImport: { id: libraryImport.id },
                state: LibraryImportRowState.NOT_FOUND,
            },
            order: { position: "ASC" },
        });
    }
}
