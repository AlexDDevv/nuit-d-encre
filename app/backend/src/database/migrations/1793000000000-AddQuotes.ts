import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Citations relevées dans un livre (publiques ou « pour moi seul ») et leurs
 * likes, un par lecteur. Les citations d'un compte effacé restent, anonymisées.
 */
export class AddQuotes1793000000000 implements MigrationInterface {
    name = "AddQuotes1793000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TABLE "quote" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "text" text NOT NULL, "page" integer, "isPrivate" boolean NOT NULL DEFAULT false, "hasSpoiler" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "bookId" uuid NOT NULL, "userId" uuid, CONSTRAINT "CHK_quote_text_length" CHECK (char_length("text") BETWEEN 1 AND 1000), CONSTRAINT "CHK_quote_page" CHECK ("page" IS NULL OR "page" >= 1), CONSTRAINT "PK_quote" PRIMARY KEY ("id"))`,
        );
        await queryRunner.query(
            `ALTER TABLE "quote" ADD CONSTRAINT "FK_quote_book" FOREIGN KEY ("bookId") REFERENCES "book"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
        );
        await queryRunner.query(
            `ALTER TABLE "quote" ADD CONSTRAINT "FK_quote_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_quote_book_created" ON "quote" ("bookId", "createdAt")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_quote_user_created" ON "quote" ("userId", "createdAt")`,
        );
        await queryRunner.query(
            `CREATE TABLE "quote_like" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "quoteId" uuid NOT NULL, "userId" uuid NOT NULL, CONSTRAINT "UQ_quote_like_user_quote" UNIQUE ("userId", "quoteId"), CONSTRAINT "PK_quote_like" PRIMARY KEY ("id"))`,
        );
        await queryRunner.query(
            `ALTER TABLE "quote_like" ADD CONSTRAINT "FK_quote_like_quote" FOREIGN KEY ("quoteId") REFERENCES "quote"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
        );
        await queryRunner.query(
            `ALTER TABLE "quote_like" ADD CONSTRAINT "FK_quote_like_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "quote_like"`);
        await queryRunner.query(`DROP INDEX "IDX_quote_user_created"`);
        await queryRunner.query(`DROP INDEX "IDX_quote_book_created"`);
        await queryRunner.query(`DROP TABLE "quote"`);
    }
}
