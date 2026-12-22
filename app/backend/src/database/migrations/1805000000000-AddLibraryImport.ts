import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Import de bibliothèque (Goodreads) : un import et ses lignes, qui servent de
 * file d'attente et de rapport. Tout part avec le compte ; un livre supprimé
 * du catalogue est seulement détaché de sa ligne.
 */
export class AddLibraryImport1805000000000 implements MigrationInterface {
    name = "AddLibraryImport1805000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TYPE "public"."library_import_row_state_enum" AS ENUM('PENDING', 'ADDED', 'ALREADY_THERE', 'NOT_FOUND')`,
        );
        await queryRunner.query(`
            CREATE TABLE "library_import" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "includeRatings" boolean NOT NULL DEFAULT false,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "finishedAt" TIMESTAMP WITH TIME ZONE,
                "userId" uuid NOT NULL,
                CONSTRAINT "PK_library_import" PRIMARY KEY ("id"),
                CONSTRAINT "FK_library_import_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE
            )
        `);
        await queryRunner.query(
            `CREATE INDEX "IDX_library_import_user_created" ON "library_import" ("userId", "createdAt")`,
        );
        await queryRunner.query(`
            CREATE TABLE "library_import_row" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "position" integer NOT NULL,
                "title" character varying(255) NOT NULL,
                "author" character varying(200) NOT NULL,
                "isbn13" character varying(13),
                "status" "public"."user_book_status_enum" NOT NULL,
                "finishedAt" date,
                "addedOn" date,
                "rating" integer,
                "pageCount" integer,
                "publisher" character varying(255),
                "publishedYear" integer,
                "state" "public"."library_import_row_state_enum" NOT NULL DEFAULT 'PENDING',
                "unknownToOpenLibrary" boolean NOT NULL DEFAULT false,
                "attempts" integer NOT NULL DEFAULT 0,
                "libraryImportId" uuid NOT NULL,
                "bookId" uuid,
                CONSTRAINT "PK_library_import_row" PRIMARY KEY ("id"),
                CONSTRAINT "FK_library_import_row_import" FOREIGN KEY ("libraryImportId") REFERENCES "library_import"("id") ON DELETE CASCADE,
                CONSTRAINT "FK_library_import_row_book" FOREIGN KEY ("bookId") REFERENCES "book"("id") ON DELETE SET NULL
            )
        `);
        await queryRunner.query(
            `CREATE INDEX "IDX_library_import_row_import_state" ON "library_import_row" ("libraryImportId", "state")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_library_import_row_book" ON "library_import_row" ("bookId")`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "library_import_row"`);
        await queryRunner.query(`DROP TABLE "library_import"`);
        await queryRunner.query(
            `DROP TYPE "public"."library_import_row_state_enum"`,
        );
    }
}
