import { MigrationInterface, QueryRunner } from "typeorm";

/** Contenus masquables : colonnes `moderatedAt` / `moderationReason`. */
const MODERATED_TABLES = [
    "book_review",
    "book_review_comment",
    "quote",
    "book_list",
    "reading_session",
];

/**
 * Signalement et modération : table `report` (cible polymorphe, un
 * signalement ouvert par lecteur et par contenu), masquage réversible porté
 * par chaque contenu, et par le compte pour la bio, l'avatar et la bannière.
 */
export class Moderation1803000000000 implements MigrationInterface {
    name = "Moderation1803000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `CREATE TYPE "public"."report_target_type_enum" AS ENUM('REVIEW', 'REVIEW_COMMENT', 'QUOTE', 'BOOK_LIST', 'READING_NOTE', 'PROFILE', 'BOOK', 'AUTHOR')`,
        );
        await queryRunner.query(
            `CREATE TYPE "public"."report_reason_enum" AS ENUM('SPAM', 'HARASSMENT', 'SEXUAL', 'UNMARKED_SPOILER', 'WRONG_INFO', 'OTHER')`,
        );
        await queryRunner.query(
            `CREATE TYPE "public"."report_status_enum" AS ENUM('OPEN', 'HIDDEN', 'DISMISSED', 'RESOLVED')`,
        );
        await queryRunner.query(`
            CREATE TABLE "report" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "reporterId" uuid,
                "targetType" "public"."report_target_type_enum" NOT NULL,
                "targetId" uuid NOT NULL,
                "targetOwnerId" uuid,
                "reason" "public"."report_reason_enum" NOT NULL,
                "details" character varying(500),
                "status" "public"."report_status_enum" NOT NULL DEFAULT 'OPEN',
                "resolvedAt" TIMESTAMP WITH TIME ZONE,
                "resolvedById" uuid,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_report" PRIMARY KEY ("id"),
                CONSTRAINT "FK_report_reporter" FOREIGN KEY ("reporterId") REFERENCES "user"("id") ON DELETE SET NULL,
                CONSTRAINT "FK_report_target_owner" FOREIGN KEY ("targetOwnerId") REFERENCES "user"("id") ON DELETE CASCADE,
                CONSTRAINT "FK_report_resolved_by" FOREIGN KEY ("resolvedById") REFERENCES "user"("id") ON DELETE SET NULL
            )`);
        await queryRunner.query(
            `CREATE INDEX "IDX_report_target" ON "report" ("targetType", "targetId")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_report_status_created" ON "report" ("status", "createdAt")`,
        );
        await queryRunner.query(
            `CREATE INDEX "IDX_report_target_owner" ON "report" ("targetOwnerId")`,
        );
        await queryRunner.query(
            `CREATE UNIQUE INDEX "UQ_report_open" ON "report" ("reporterId", "targetType", "targetId") WHERE "status" = 'OPEN'`,
        );
        for (const table of MODERATED_TABLES) {
            await queryRunner.query(
                `ALTER TABLE "${table}" ADD "moderatedAt" TIMESTAMP WITH TIME ZONE, ADD "moderationReason" "public"."report_reason_enum"`,
            );
        }
        await queryRunner.query(
            `ALTER TABLE "user" ADD "profileModeratedAt" TIMESTAMP WITH TIME ZONE, ADD "profileModerationReason" "public"."report_reason_enum"`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "user" DROP COLUMN "profileModerationReason", DROP COLUMN "profileModeratedAt"`,
        );
        for (const table of MODERATED_TABLES) {
            await queryRunner.query(
                `ALTER TABLE "${table}" DROP COLUMN "moderationReason", DROP COLUMN "moderatedAt"`,
            );
        }
        await queryRunner.query(`DROP TABLE "report"`);
        await queryRunner.query(`DROP TYPE "public"."report_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."report_reason_enum"`);
        await queryRunner.query(`DROP TYPE "public"."report_target_type_enum"`);
    }
}
