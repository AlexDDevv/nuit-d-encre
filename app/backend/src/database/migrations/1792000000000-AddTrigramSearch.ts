import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Recherche tolérante aux fautes : extension pg_trgm (similarité par
 * trigrammes) et `immutable_unaccent`, version IMMUTABLE d'`unaccent` (qui
 * n'est que STABLE), utilisable dans un index d'expression le jour où le
 * catalogue en aura besoin.
 */
export class AddTrigramSearch1792000000000 implements MigrationInterface {
    name = "AddTrigramSearch1792000000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
        await queryRunner.query(
            `CREATE OR REPLACE FUNCTION immutable_unaccent(text) RETURNS text
             AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$
             LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `DROP FUNCTION IF EXISTS immutable_unaccent(text)`,
        );
        await queryRunner.query(`DROP EXTENSION IF EXISTS pg_trgm`);
    }
}
