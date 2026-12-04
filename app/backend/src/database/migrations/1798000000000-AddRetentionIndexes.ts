import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Index des lectures ajoutées par la rétention : le journal par lecteur (le
 * seul index qui commençait par userId est parti avec la colonne xpKey) et
 * par date (purge quotidienne), livres et auteurs par créateur (compteurs du
 * profil).
 */
export class AddRetentionIndexes1798000000000 implements MigrationInterface {
    name = "AddRetentionIndexes1798000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE INDEX "IDX_user_actions_user_created" ON "user_actions" ("userId", "createdAt")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_user_actions_created" ON "user_actions" ("createdAt")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_book_user" ON "book" ("userId")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_author_user" ON "author" ("userId")`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_author_user"`);
        await queryRunner.query(`DROP INDEX "IDX_book_user"`);
        await queryRunner.query(`DROP INDEX "IDX_user_actions_created"`);
        await queryRunner.query(`DROP INDEX "IDX_user_actions_user_created"`);
    }
}
