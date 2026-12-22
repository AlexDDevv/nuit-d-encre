import { useQuery } from "@apollo/client";
import { GET_MISSING_BOOKS } from "@/graphql/libraryImport/libraryImport";
import { MissingBook } from "@/types/types";

/** Livres introuvables du dernier import, dans l'ordre du fichier. */
export function useMissingBooks() {
    const { data, loading, error, refetch } = useQuery<{
        myLatestLibraryImport: { id: string; missingBooks: MissingBook[] };
    }>(GET_MISSING_BOOKS);
    return {
        books: data?.myLatestLibraryImport.missingBooks ?? [],
        loading,
        error,
        refetch,
    };
}
