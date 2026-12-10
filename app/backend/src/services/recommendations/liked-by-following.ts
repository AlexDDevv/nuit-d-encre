import { In } from "typeorm";
import { Book } from "../../database/entities/book/book";
import { User } from "../../database/entities/user/user";
import { FollowingLikedBook } from "../../database/filteredResults/books/following-liked-book";

export const LIKED_BY_FOLLOWING_LIMIT = 12;
const NAMED_LIKERS = 2;

/**
 * Un « j'aime » par lecteur suivi et par livre, daté du plus récent : une
 * recommandation, un favori (daté de la dernière modification de l'entrée)
 * ou une critique notée 4 ou 5. Trois données publiques ; rien d'autre de la
 * bibliothèque n'est lu. `$1` = lecteur connecté.
 */
const FOLLOWED_LIKES_CTE = `
WITH likes AS (
    SELECT br."userId", br."bookId", br."createdAt" AS liked_at
    FROM "book_recommendation" br
    UNION ALL
    SELECT ub."userId", ub."bookId", ub."updatedAt"
    FROM "user_book" ub WHERE ub."isFavorite" = true
    UNION ALL
    SELECT rv."userId", rv."bookId", rv."createdAt"
    FROM "book_review" rv WHERE rv."rating" >= 4
), per_reader AS (
    SELECT l."bookId", l."userId", MAX(l.liked_at) AS liked_at
    FROM likes l
    INNER JOIN "user_follow" uf
        ON uf."followingId" = l."userId" AND uf."followerId" = $1
    GROUP BY l."bookId", l."userId"
)`;

type RankedBook = { bookId: string; likerCount: number };
type NamedLiker = { bookId: string; userId: string };

/**
 * Livres aimés par les lecteurs que `viewerId` suit. Tri : hors de sa
 * bibliothèque d'abord, puis nombre d'abonnements qui l'aiment, « j'aime » le
 * plus récent, id.
 */
export async function findLikedByFollowing(
    viewerId: string,
    limit: number,
): Promise<FollowingLikedBook[]> {
    const ranked: RankedBook[] = await Book.query(
        `${FOLLOWED_LIKES_CTE}
        SELECT pr."bookId" AS "bookId", COUNT(*)::int AS "likerCount"
        FROM per_reader pr
        GROUP BY pr."bookId"
        ORDER BY
            EXISTS (SELECT 1 FROM "user_book" mine
                    WHERE mine."bookId" = pr."bookId" AND mine."userId" = $1) ASC,
            COUNT(*) DESC,
            MAX(pr.liked_at) DESC,
            pr."bookId" ASC
        LIMIT $2`,
        [viewerId, limit],
    );
    if (ranked.length === 0) return [];

    const bookIds = ranked.map((row) => row.bookId);
    const [named, books]: [NamedLiker[], Book[]] = await Promise.all([
        Book.query(
            `${FOLLOWED_LIKES_CTE}
            SELECT "bookId", "userId" FROM (
                SELECT pr."bookId", pr."userId", ROW_NUMBER() OVER (
                    PARTITION BY pr."bookId"
                    ORDER BY pr.liked_at DESC, pr."userId" ASC
                ) AS rank
                FROM per_reader pr WHERE pr."bookId" = ANY($2)
            ) t WHERE rank <= $3
            ORDER BY "bookId", rank`,
            [viewerId, bookIds, NAMED_LIKERS],
        ),
        Book.find({
            where: { id: In(bookIds) },
            relations: { author: true, category: true },
        }),
    ]);

    const users = await User.findBy({
        id: In([...new Set(named.map((row) => row.userId))]),
    });
    const userById = new Map(users.map((user) => [user.id, user]));
    const bookById = new Map(books.map((book) => [book.id, book]));

    return ranked.flatMap(({ bookId, likerCount }) => {
        const book = bookById.get(bookId);
        if (!book) return [];
        const likers = named
            .filter((row) => row.bookId === bookId)
            .flatMap((row) => {
                const user = userById.get(row.userId);
                return user
                    ? [
                          {
                              id: user.id,
                              userName: user.userName,
                              avatar: user.avatar ?? null,
                              level: user.level,
                          },
                      ]
                    : [];
            });
        return [{ book, likerCount, likers }];
    });
}
