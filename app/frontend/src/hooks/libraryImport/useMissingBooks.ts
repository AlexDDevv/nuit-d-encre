import { useQuery } from "@apollo/client";
import { GET_MISSING_BOOKS } from "@/graphql/libraryImport/libraryImport";
import { MissingBook } from "@/types/types";

/**
 * Livres introuvables du dernier import, dans l'ordre du fichier. La liste ne
 * change plus une fois l'import fini : une seule lecture suffit.
 */
export function useMissingBooks() {
    const { data, loading, error, refetch } = useQuery<{
        myLatestLibraryImport: { id: string; missingBooks: MissingBook[] };
    }>(GET_MISSING_BOOKS, { fetchPolicy: "cache-first" });
    return {
        books: data?.myLatestLibraryImport.missingBooks ?? [],
        loading,
        error,
        refetch,
    };
}
