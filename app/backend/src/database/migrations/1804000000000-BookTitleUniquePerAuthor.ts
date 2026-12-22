import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Un titre n'est plus unique dans tout le catalogue mais par auteur : deux
 * auteurs peuvent avoir chacun leur « Poèmes ». L'auteur vient en premier dans
 * l'index, qui sert ainsi aussi à lister ses livres.
 */
export class BookTitleUniquePerAuthor1804000000000 implements MigrationInterface {
    name = "BookTitleUniquePerAuthor1804000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "book" DROP CONSTRAINT "UQ_c10a44a29ef231062f22b1b7ac5"`,
        );
        await queryRunner.query(
            `ALTER TABLE "book" ADD CONSTRAINT "UQ_book_author_title" UNIQUE ("authorId", "title")`,
        );
    }

    /** Échoue si deux auteurs partagent déjà un titre : à départager à la main. */
    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "book" DROP CONSTRAINT "UQ_book_author_title"`,
        );
        await queryRunner.query(
            `ALTER TABLE "book" ADD CONSTRAINT "UQ_c10a44a29ef231062f22b1b7ac5" UNIQUE ("title")`,
        );
    }
}
