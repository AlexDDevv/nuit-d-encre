import { ApolloClient } from "@apollo/client";
import { LibraryImport } from "@/types/types";

/**
 * Des livres viennent d'entrer dans les rayons : recharge les vues affichées
 * qui les montrent, et l'XP du lecteur si le forfait est tombé.
 */
export function refreshLibrary(
    client: ApolloClient<object>,
    { xpGranted }: Pick<LibraryImport, "xpGranted">,
): void {
    void client.refetchQueries({
        include: xpGranted ? ["Whoami"] : [],
        updateCache(cache) {
            cache.evict({ id: "ROOT_QUERY", fieldName: "userBooks" });
            cache.evict({
                id: "ROOT_QUERY",
                fieldName: "userBookStatusCounts",
            });
        },
    });
}
