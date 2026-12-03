import { MigrationInterface, QueryRunner } from "typeorm";

/** Date de première publication d'une liste : l'annonce du fil ne remonte pas. */
export class AddBookListPublishedAt1795000000000 implements MigrationInterface {
    name = "AddBookListPublishedAt1795000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "book_list" ADD "publishedAt" TIMESTAMP WITH TIME ZONE`,
        );
        // Listes déjà annoncées : la date de leur annonce actuelle.
        await queryRunner.query(
            `UPDATE "book_list" "l" SET "publishedAt" = "a"."createdAt"
             FROM "user_actions" "a"
             WHERE "a"."type" = 'BOOK_LIST_SHARED' AND "a"."targetId" = "l"."id"::text`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "book_list" DROP COLUMN "publishedAt"`,
        );
    }
}
