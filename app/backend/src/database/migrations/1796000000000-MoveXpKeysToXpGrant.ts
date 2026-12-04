import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * La clé de déduplication de l'XP quitte le journal d'activité (purgé après
 * 13 mois) pour sa propre table, sans date ni texte : purger le journal ne
 * permet pas de regagner une XP déjà accordée.
 */
export class MoveXpKeysToXpGrant1796000000000 implements MigrationInterface {
    name = "MoveXpKeysToXpGrant1796000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TABLE "xp_grant" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "type" character varying(255) NOT NULL, "xpKey" character varying(255) NOT NULL, "userId" uuid NOT NULL, CONSTRAINT "PK_xp_grant" PRIMARY KEY ("id"))`,
        );
        await queryRunner.query(
            `ALTER TABLE "xp_grant" ADD CONSTRAINT "FK_xp_grant_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
        );
        await queryRunner.query(
            `CREATE UNIQUE INDEX "UQ_xp_grant_user_type_xpKey" ON "xp_grant" ("userId", "type", "xpKey")`,
        );
        await queryRunner.query(
            `INSERT INTO "xp_grant" ("userId", "type", "xpKey")
             SELECT DISTINCT "userId", "type", "xpKey" FROM "user_actions"
             WHERE "xpKey" IS NOT NULL AND "userId" IS NOT NULL`,
        );
        await queryRunner.query(`DROP INDEX "UQ_user_actions_user_type_xpKey"`);
        await queryRunner.query(
            `ALTER TABLE "user_actions" DROP COLUMN "xpKey"`,
        );
    }

    // Retour arrière : la colonne revient vide, les clés déjà accordées ne
    // dédupliquent plus rien (comme avant la migration 1785000000000).
    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "user_actions" ADD COLUMN "xpKey" character varying(255)`,
        );
        await queryRunner.query(
            `CREATE UNIQUE INDEX "UQ_user_actions_user_type_xpKey" ON "user_actions" ("userId", "type", "xpKey") WHERE "xpKey" IS NOT NULL`,
        );
        await queryRunner.query(`DROP TABLE "xp_grant"`);
    }
}
