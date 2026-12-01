import { useQuery } from "@apollo/client";
import { GET_USER_BOOK } from "@/graphql/user/userBook";
import { GET_USER_PROFILE } from "@/graphql/user/profile";
import { GRAPHQL_ERROR_CODES, hasGraphQLErrorCode } from "@/lib/graphqlErrors";
import { User, UserBook } from "@/types/types";
import { useReadingSessions } from "./useReadingSessions";

/**
 * Carnet d'un autre lecteur : son entrée de bibliothèque, ses séances (notes
 * partagées seulement, filtrées par le serveur) et son profil pour l'en-tête,
 * y compris quand sa bibliothèque est privée.
 */
export function useReaderCarnet(userId?: string, userBookId?: string) {
    const profile = useQuery<{ getUserProfile: User }>(GET_USER_PROFILE, {
        variables: { id: userId },
        skip: !userId,
    });
    const entry = useQuery<{ userBook: UserBook | null }>(GET_USER_BOOK, {
        variables: { userBookId },
        skip: !userBookId,
    });
    const isPrivate = hasGraphQLErrorCode(
        entry.error,
        GRAPHQL_ERROR_CODES.forbidden,
    );
    const journal = useReadingSessions(
        entry.data?.userBook ? userBookId : undefined,
    );

    return {
        reader: profile.data?.getUserProfile ?? entry.data?.userBook?.user,
        userBook: entry.data?.userBook ?? null,
        isPrivate,
        loading: profile.loading || entry.loading,
        error: isPrivate ? undefined : (entry.error ?? profile.error),
        refetch: () => void entry.refetch(),
        journal,
    };
}
