import { useQuery } from "@apollo/client";
import {
    GET_LIKED_BY_FOLLOWING,
    GET_SIMILAR_AUTHORS,
    GET_SIMILAR_BOOKS,
} from "@/graphql/book/recommendations";
import {
    AuthorCardProps,
    BookCardData,
    FollowingLikedBook,
} from "@/types/types";

/** Livres de la même catégorie (hors auteur du livre), pour la fiche livre. */
export function useSimilarBooks(bookId: string) {
    const { data, loading, error, refetch } = useQuery<{
        similarBooks: BookCardData[];
    }>(GET_SIMILAR_BOOKS, { variables: { bookId } });
    return { books: data?.similarBooks ?? [], loading, error, refetch };
}

/** Auteurs de la même catégorie dominante, pour la fiche auteur. */
export function useSimilarAuthors(authorId: string) {
    const { data, loading, error, refetch } = useQuery<{
        similarAuthors: AuthorCardProps[];
    }>(GET_SIMILAR_AUTHORS, { variables: { authorId } });
    return { authors: data?.similarAuthors ?? [], loading, error, refetch };
}

/** Livres aimés par les lecteurs suivis, pour le fil. */
export function useLikedByFollowing(skip: boolean) {
    const { data, loading, error, refetch } = useQuery<{
        likedByFollowing: FollowingLikedBook[];
    }>(GET_LIKED_BY_FOLLOWING, { skip });
    return { items: data?.likedByFollowing ?? [], loading, error, refetch };
}
