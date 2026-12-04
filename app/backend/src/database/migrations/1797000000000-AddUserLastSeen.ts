import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Dernière visite et préavis d'inactivité : base de l'effacement des comptes
 * absents depuis trois ans. Les comptes existants partent de la date de la
 * migration (aucune visite n'était enregistrée avant).
 */
export class AddUserLastSeen1797000000000 implements MigrationInterface {
    name = "AddUserLastSeen1797000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "user" ADD "lastSeenAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
        );
        await queryRunner.query(
            `ALTER TABLE "user" ADD "inactivityNoticeSentAt" TIMESTAMP WITH TIME ZONE`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_user_last_seen" ON "user" ("lastSeenAt")`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_user_last_seen"`);
        await queryRunner.query(
            `ALTER TABLE "user" DROP COLUMN "inactivityNoticeSentAt"`,
        );
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "lastSeenAt"`);
    }
}
