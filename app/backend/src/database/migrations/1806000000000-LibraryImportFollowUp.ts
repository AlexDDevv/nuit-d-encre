import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Suivi d'un import : le forfait d'XP est-il tombé avec lui (le journal est
 * purgé, l'import doit s'en souvenir), et quand la recherche a-t-elle avancé
 * pour la dernière fois. `unknownToOpenLibrary` a été ajoutée après coup à la
 * migration précédente : une base qui l'avait déjà jouée la reçoit ici.
 */
export class LibraryImportFollowUp1806000000000 implements MigrationInterface {
    name = "LibraryImportFollowUp1806000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "library_import_row" ADD COLUMN IF NOT EXISTS "unknownToOpenLibrary" boolean NOT NULL DEFAULT false`,
        );
        await queryRunner.query(
            `ALTER TABLE "library_import" ADD "xpGranted" boolean NOT NULL DEFAULT false, ADD "lastProgressAt" TIMESTAMP WITH TIME ZONE`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "library_import" DROP COLUMN "lastProgressAt", DROP COLUMN "xpGranted"`,
        );
    }
}
