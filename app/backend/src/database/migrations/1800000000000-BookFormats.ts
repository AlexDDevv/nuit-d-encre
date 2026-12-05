import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Formats d'édition : ajoute grand format, semi-poche, numérique et livre
 * audio, et retire « softcover », doublon de « paperback » (un broché est une
 * couverture souple) qui s'affichait pourtant « Poche ». Postgres ne retire pas
 * une valeur d'enum : le type est recréé. Le retour replie les nouveaux formats
 * sur « paperback ».
 */
export class BookFormats1800000000000 implements MigrationInterface {
    name = "BookFormats1800000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await this.recreateEnum(
            queryRunner,
            [
                "hardcover",
                "paperback",
                "large",
                "semi_pocket",
                "pocket",
                "ebook",
                "audiobook",
            ],
            `CASE WHEN "format"::text = 'softcover' THEN 'paperback' ELSE "format"::text END`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await this.recreateEnum(
            queryRunner,
            ["hardcover", "paperback", "softcover", "pocket"],
            `CASE WHEN "format"::text IN ('large', 'semi_pocket', 'ebook', 'audiobook') THEN 'paperback' ELSE "format"::text END`,
        );
    }

    private async recreateEnum(
        queryRunner: QueryRunner,
        values: string[],
        mapping: string,
    ): Promise<void> {
        const list = values.map((v) => `'${v}'`).join(", ");
        await queryRunner.query(
            `ALTER TYPE "public"."book_format_enum" RENAME TO "book_format_enum_old"`,
        );
        await queryRunner.query(
            `CREATE TYPE "public"."book_format_enum" AS ENUM(${list})`,
        );
        await queryRunner.query(
            `ALTER TABLE "book" ALTER COLUMN "format" TYPE "public"."book_format_enum" USING (${mapping})::"public"."book_format_enum"`,
        );
        await queryRunner.query(`DROP TYPE "public"."book_format_enum_old"`);
    }
}
