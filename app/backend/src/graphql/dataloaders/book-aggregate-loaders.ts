import { EntityTarget, ObjectLiteral } from "typeorm";
import { dataSource } from "../../database/config/datasource";
import { BookReview } from "../../database/entities/book/bookReview";
import { BookRecommendation } from "../../database/entities/book/bookRecommendation";
import { BookReviewVote } from "../../database/entities/book/bookReviewVote";
import { logger } from "../../utils/logger";
import { notModerated } from "../../utils/visibility";

/**
 * Re-mappe des lignes `{ key, value }` sur la liste de clés demandées,
 * en respectant l'ordre et en comblant les clés absentes par `fallback`.
 * (DataLoader exige un tableau aligné sur les clés en entrée.)
 */
export function mapRowsToKeys<K extends string | number, V>(
    keys: readonly K[],
    rows: { key: K; value: V }[],
    fallback: V,
): V[] {
    const byKey = new Map<K, V>(rows.map((r) => [r.key, r.value]));
    return keys.map((k) => byKey.get(k) ?? fallback);
}

/**
 * Nombre de lignes de `entity` par valeur de sa colonne `column` (clé
 * étrangère), aligné sur `ids` : 0 pour une clé sans ligne. Un échec de la
 * base dégrade en 0 plutôt que de casser la requête.
 */
export async function batchCountBy(
    entity: EntityTarget<ObjectLiteral>,
    column: string,
    ids: readonly string[],
    condition?: string,
): Promise<number[]> {
    const ref = `counted.${column}`;
    try {
        const raw = await dataSource
            .getRepository(entity)
            .createQueryBuilder("counted")
            .select(ref, "key")
            .addSelect("COUNT(*)", "count")
            .where(`${ref} IN (:...ids)`, { ids })
            .andWhere(condition ?? "TRUE")
            .groupBy(ref)
            .getRawMany<{ key: string; count: string }>();
        const rows = raw.map((r) => ({ key: r.key, value: Number(r.count) }));
        return mapRowsToKeys<string, number>(ids, rows, 0);
    } catch (error) {
        logger.error(
            { err: error, column },
            "DataLoader de compteurs en échec",
        );
        return ids.map(() => 0);
    }
}

export async function batchAverageRating(
    ids: readonly string[],
): Promise<(number | null)[]> {
    try {
        const raw = await BookReview.createQueryBuilder("review")
            .select("review.bookId", "bookId")
            .addSelect("AVG(review.rating)", "avg")
            .where("review.bookId IN (:...ids)", { ids })
            .andWhere(notModerated("review"))
            .groupBy("review.bookId")
            .getRawMany<{ bookId: string; avg: string }>();

        const rows = raw.map((r) => {
            const avg = Number(r.avg);
            return {
                key: r.bookId,
                value: Number.isFinite(avg) ? parseFloat(avg.toFixed(2)) : null,
            };
        });
        return mapRowsToKeys<string, number | null>(ids, rows, null);
    } catch (error) {
        // Dégradation gracieuse : un échec DB ne casse pas la requête
        // catalogue, la carte s'affiche sans note (comportement historique).
        logger.error({ err: error }, "DataLoader des notes moyennes en échec");
        return ids.map(() => null);
    }
}

/** Critiques non masquées : le compteur est le même pour tous. */
export function batchReviewCount(ids: readonly string[]): Promise<number[]> {
    return batchCountBy(BookReview, "bookId", ids, notModerated("counted"));
}

export function batchRecommendationCount(
    ids: readonly string[],
): Promise<number[]> {
    return batchCountBy(BookRecommendation, "bookId", ids);
}

/** Compteurs de votes d'une critique. */
export type ReviewVoteCounts = { helpful: number; notHelpful: number };

/**
 * Votes « utile » / « pas utile » par critique, en un GROUP BY pour toute la
 * page. Toujours à jour, y compris dans la réponse d'une mutation de vote
 * (la critique renvoyée n'a pas ses votes chargés).
 */
export async function batchReviewVoteCounts(
    reviewIds: readonly string[],
): Promise<ReviewVoteCounts[]> {
    const raw = await BookReviewVote.createQueryBuilder("vote")
        .select("vote.reviewId", "reviewId")
        .addSelect("COUNT(*) FILTER (WHERE vote.isHelpful)", "helpful")
        .addSelect("COUNT(*) FILTER (WHERE NOT vote.isHelpful)", "notHelpful")
        .where("vote.reviewId IN (:...reviewIds)", { reviewIds })
        .groupBy("vote.reviewId")
        .getRawMany<{
            reviewId: string;
            helpful: string;
            notHelpful: string;
        }>();

    const rows = raw.map((r) => ({
        key: r.reviewId,
        value: { helpful: Number(r.helpful), notHelpful: Number(r.notHelpful) },
    }));
    return mapRowsToKeys<string, ReviewVoteCounts>(reviewIds, rows, {
        helpful: 0,
        notHelpful: 0,
    });
}
