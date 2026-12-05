import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Filtre du fil par famille d'action (`activityFeed(category)`) : sans index
 * sur le type, une famille rare (auteurs, recommandations) parcourt tout le
 * journal par date pour n'en garder que quelques lignes.
 */
export class AddUserActionsTypeIndex1801000000000 implements MigrationInterface {
    name = "AddUserActionsTypeIndex1801000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE INDEX "IDX_user_actions_type_created" ON "user_actions" ("type", "createdAt")`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_user_actions_type_created"`);
    }
}
