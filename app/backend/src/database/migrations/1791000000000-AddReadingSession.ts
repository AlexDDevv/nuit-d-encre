import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Progression de lecture : numéro de lecture sur l'entrée de bibliothèque et
 * séances (page atteinte par jour, note partageable). Une date de fin n'a de
 * sens que pour un livre « lu » : on efface celles des autres statuts.
 */
export class AddReadingSession1791000000000 implements MigrationInterface {
    name = "AddReadingSession1791000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "user_book" ADD "readingNumber" integer NOT NULL DEFAULT 1`,
        );
        await queryRunner.query(
            `CREATE TABLE "reading_session" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "readingNumber" integer NOT NULL DEFAULT 1, "page" integer NOT NULL, "readOn" date NOT NULL, "note" text, "isShared" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userBookId" uuid NOT NULL, CONSTRAINT "CHK_reading_session_page" CHECK ("page" >= 0), CONSTRAINT "PK_reading_session" PRIMARY KEY ("id"))`,
        );
        await queryRunner.query(
            `ALTER TABLE "reading_session" ADD CONSTRAINT "FK_reading_session_user_book" FOREIGN KEY ("userBookId") REFERENCES "user_book"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_reading_session_book_reading" ON "reading_session" ("userBookId", "readingNumber", "readOn")`,
        );
        await queryRunner.query(
            `UPDATE "user_book" SET "finishedAt" = NULL WHERE "status" <> 'READ' AND "finishedAt" IS NOT NULL`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `DROP INDEX "IDX_reading_session_book_reading"`,
        );
        await queryRunner.query(`DROP TABLE "reading_session"`);
        await queryRunner.query(
            `ALTER TABLE "user_book" DROP COLUMN "readingNumber"`,
        );
        // Les dates de fin effacées par `up` ne sont pas restaurées.
    }
}
