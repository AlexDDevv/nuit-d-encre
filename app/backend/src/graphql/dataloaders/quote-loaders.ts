import { In } from "typeorm";
import { batchCountBy } from "./book-aggregate-loaders";
import { QuoteLike } from "../../database/entities/book/quote-like";
import { User } from "../../database/entities/user/user";

type GetUser = () => Promise<User | null>;

/** Nombre de likes de chaque citation, en une requête pour la page. */
export function batchQuoteLikeCount(
    quoteIds: readonly string[],
): Promise<number[]> {
    return batchCountBy(QuoteLike, "quoteId", quoteIds);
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
