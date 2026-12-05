import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Retire l'ISBN-10 des livres. Il n'est plus attribué depuis 2007, se déduit
 * de l'ISBN-13 quand celui-ci commence par 978 et n'existe pas pour un 979 :
 * le demander laissait des fiches « manquant » impossibles à compléter. La
 * recherche par ISBN-10 reste, convertie en ISBN-13 (`utils/search-terms.ts`).
 * Le retour recrée la colonne vide.
 */
export class DropBookIsbn101799000000000 implements MigrationInterface {
    name = "DropBookIsbn101799000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "book" DROP CONSTRAINT "UQ_f3fe6c2f9b4945fc95e6d4fd2e6"`,
        );
        await queryRunner.query(`ALTER TABLE "book" DROP COLUMN "isbn10"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "book" ADD "isbn10" character varying(10)`,
        );
        await queryRunner.query(
            `ALTER TABLE "book" ADD CONSTRAINT "UQ_f3fe6c2f9b4945fc95e6d4fd2e6" UNIQUE ("isbn10")`,
        );
    }
}
