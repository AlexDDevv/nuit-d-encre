import { Arg, Authorized, Ctx, ID, Int, Query, Resolver } from "type-graphql";
import { Book } from "../../../database/entities/book/book";
import { Author } from "../../../database/entities/author/author";
import { Context } from "../../../types/types";
import { getCurrentUser, requireUser } from "../../../utils/current-user";
import { FollowingLikedBook } from "../../../database/filteredResults/books/following-liked-book";
import {
    LIKED_BY_FOLLOWING_LIMIT,
    findLikedByFollowing,
} from "../../../services/recommendations/liked-by-following";
import {
    SIMILAR_BOOKS_LIMIT,
    findSimilarBooks,
} from "../../../services/recommendations/similar-books";
import {
    SIMILAR_AUTHORS_LIMIT,
    findSimilarAuthors,
} from "../../../services/recommendations/similar-authors";

const clampLimit = (limit: number, max: number) =>
    Math.min(Math.max(limit, 1), max);

/**
 * Sections de découverte : livres de la même catégorie, auteurs proches,
 * livres aimés par mes abonnements. Une
 * query par section, chargée à part de la fiche : l'ordre dépend du lecteur
 * (ce qu'il n'a pas encore passe d'abord) et ne doit pas se mêler au cache
 * du livre ou de l'auteur.
 */
@Resolver()
export class RecommendationsResolver {
    @Query(() => [Book])
    async similarBooks(
        @Arg("bookId", () => ID) bookId: string,
        @Arg("limit", () => Int, { defaultValue: SIMILAR_BOOKS_LIMIT })
        limit: number,
        @Ctx() context: Context,
    ): Promise<Book[]> {
        const viewer = await getCurrentUser(context);
        return findSimilarBooks(
            bookId,
            viewer?.id ?? null,
            clampLimit(limit, SIMILAR_BOOKS_LIMIT),
        );
    }

    @Query(() => [Author])
    async similarAuthors(
        @Arg("authorId", () => ID) authorId: string,
        @Arg("limit", () => Int, { defaultValue: SIMILAR_AUTHORS_LIMIT })
        limit: number,
        @Ctx() context: Context,
    ): Promise<Author[]> {
        const viewer = await getCurrentUser(context);
        return findSimilarAuthors(
            authorId,
            viewer?.id ?? null,
            clampLimit(limit, SIMILAR_AUTHORS_LIMIT),
        );
    }

    @Authorized()
    @Query(() => [FollowingLikedBook])
    async likedByFollowing(
        @Arg("limit", () => Int, { defaultValue: LIKED_BY_FOLLOWING_LIMIT })
        limit: number,
        @Ctx() context: Context,
    ): Promise<FollowingLikedBook[]> {
        const user = await requireUser(context);
        return findLikedByFollowing(
            user.id,
            clampLimit(limit, LIKED_BY_FOLLOWING_LIMIT),
        );
    }
}
