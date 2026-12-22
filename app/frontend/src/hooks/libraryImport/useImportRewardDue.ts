import { useQuery } from "@apollo/client";
import { GET_IMPORT_REWARD_DUE } from "@/graphql/libraryImport/libraryImport";

/** Le forfait d'XP de l'import attend encore ce lecteur : le back le sait. */
export function useImportRewardDue(): boolean {
    const { data } = useQuery<{ isLibraryImportRewardDue: boolean }>(
        GET_IMPORT_REWARD_DUE,
        { fetchPolicy: "network-only" },
    );
    return data?.isLibraryImportRewardDue ?? false;
}
