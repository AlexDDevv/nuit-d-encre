import { In } from "typeorm";
import { QuoteLike } from "../../database/entities/book/quote-like";
import { User } from "../../database/entities/user/user";

type GetUser = () => Promise<User | null>;

/** Nombre de likes de chaque citation, en une requête pour la page. */
export async function batchQuoteLikeCount(
    quoteIds: readonly string[],
): Promise<number[]> {
    const raw = await QuoteLike.createQueryBuilder("like")
        .select('"like"."quoteId"', "quoteId")
        .addSelect("COUNT(*)", "count")
        .where('"like"."quoteId" IN (:...quoteIds)', { quoteIds })
        .groupBy('"like"."quoteId"')
        .getRawMany<{ quoteId: string; count: string }>();
    const byQuote = new Map(raw.map((r) => [r.quoteId, Number(r.count)]));
    return quoteIds.map((id) => byQuote.get(id) ?? 0);
}

/** Le lecteur courant aime-t-il chaque citation ? (false pour un visiteur) */
export function makeQuoteLikedByMeBatch(getUser: GetUser) {
    return async (quoteIds: readonly string[]): Promise<boolean[]> => {
        const user = await getUser();
        if (!user) return quoteIds.map(() => false);
        const likes = await QuoteLike.find({
            where: { user: { id: user.id }, quote: { id: In([...quoteIds]) } },
            relations: { quote: true },
        });
        const liked = new Set(likes.map((l) => l.quote.id));
        return quoteIds.map((id) => liked.has(id));
    };
}
