import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Listes de livres d'un lecteur (« pour moi seul » par défaut) et leurs
 * livres, ordonnés, avec un petit mot facultatif. Les listes partent avec le
 * compte ; un livre supprimé du catalogue part de ses listes.
 */
export class AddBookLists1794000000000 implements MigrationInterface {
    name = "AddBookLists1794000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TABLE "book_list" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "name" character varying(80) NOT NULL, "description" character varying(500), "isPrivate" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" uuid NOT NULL, CONSTRAINT "CHK_book_list_name_length" CHECK (char_length("name") BETWEEN 1 AND 80), CONSTRAINT "PK_book_list" PRIMARY KEY ("id"))`,
        );
        await queryRunner.query(
            `ALTER TABLE "book_list" ADD CONSTRAINT "FK_book_list_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_book_list_user_updated" ON "book_list" ("userId", "updatedAt")`,
        );
        await queryRunner.query(
            `CREATE TABLE "book_list_item" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "position" integer NOT NULL, "note" character varying(280), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "listId" uuid NOT NULL, "bookId" uuid NOT NULL, CONSTRAINT "CHK_book_list_item_position" CHECK ("position" >= 0), CONSTRAINT "UQ_book_list_item_list_book" UNIQUE ("listId", "bookId"), CONSTRAINT "PK_book_list_item" PRIMARY KEY ("id"))`,
        );
        await queryRunner.query(
            `ALTER TABLE "book_list_item" ADD CONSTRAINT "FK_book_list_item_list" FOREIGN KEY ("listId") REFERENCES "book_list"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
        );
        await queryRunner.query(
            `ALTER TABLE "book_list_item" ADD CONSTRAINT "FK_book_list_item_book" FOREIGN KEY ("bookId") REFERENCES "book"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_book_list_item_book" ON "book_list_item" ("bookId")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_book_list_item_list_position" ON "book_list_item" ("listId", "position")`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `DROP INDEX "IDX_book_list_item_list_position"`,
        );
        await queryRunner.query(`DROP INDEX "IDX_book_list_item_book"`);
        await queryRunner.query(`DROP TABLE "book_list_item"`);
        await queryRunner.query(`DROP INDEX "IDX_book_list_user_updated"`);
        await queryRunner.query(`DROP TABLE "book_list"`);
    }
}
