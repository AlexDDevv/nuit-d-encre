import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Notifications calculées à la lecture : seule la date de dernière ouverture
 * est stockée. Les comptes existants partent de maintenant, sans avalanche de
 * « nouveau » au déploiement. Index des clés étrangères lues par les sources
 * (abonnés d'un lecteur, commentaires, votes et likes d'un contenu).
 */
export class NotificationsSeenAt1802000000000 implements MigrationInterface {
    name = "NotificationsSeenAt1802000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "user" ADD "notificationsSeenAt" TIMESTAMP WITH TIME ZONE`,
        );
        await queryRunner.query(
            `UPDATE "user" SET "notificationsSeenAt" = now()`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_user_follow_following_created" ON "user_follow" ("followingId", "createdAt")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_book_review_comment_review" ON "book_review_comment" ("reviewId")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_book_review_vote_review" ON "book_review_vote" ("reviewId")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_quote_like_quote" ON "quote_like" ("quoteId")`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_quote_like_quote"`);
        await queryRunner.query(`DROP INDEX "IDX_book_review_vote_review"`);
        await queryRunner.query(`DROP INDEX "IDX_book_review_comment_review"`);
        await queryRunner.query(
            `DROP INDEX "IDX_user_follow_following_created"`,
        );
        await queryRunner.query(
            `ALTER TABLE "user" DROP COLUMN "notificationsSeenAt"`,
        );
    }
}
