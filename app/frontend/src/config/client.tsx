import { VITE_GRAPHQL_ENDPOINT } from "@/config/config";
import { ApolloClient, InMemoryCache, Reference } from "@apollo/client";
import { offsetLimitPagination } from "@apollo/client/utilities";
import { mergeSearchPages } from "@/lib/bookSearch";
import { mergeNotificationPages } from "@/lib/notification";
import { SearchPage } from "@/types/types";

export const client = new ApolloClient({
    uri: VITE_GRAPHQL_ENDPOINT,
    cache: new InMemoryCache({
        typePolicies: {
            Query: {
                fields: {
                    // Fil : une entrée par famille d'action, « Voir plus »
                    // ajoute la page suivante (offset).
                    activityFeed: offsetLimitPagination(["category"]),
                    globalActivityFeed: offsetLimitPagination(["category"]),
                    // Notifications : « Voir plus » ajoute la page suivante,
                    // sans répéter un groupe remonté en tête entre deux pages.
                    notifications: {
                        keyArgs: false,
                        merge(
                            existing: readonly Reference[] | undefined,
                            incoming: readonly Reference[],
                            { args },
                        ) {
                            return mergeNotificationPages(
                                existing,
                                incoming,
                                args?.offset ?? 0,
                                (ref) => ref.__ref,
                            );
                        },
                    },
                    // « Voir plus » : une entrée par recherche, les pages
                    // suivantes s'ajoutent à la première.
                    searchBooks: {
                        keyArgs: ["query"],
                        merge(
                            existing: SearchPage<Reference> | undefined,
                            incoming: SearchPage<Reference>,
                            { args },
                        ) {
                            return mergeSearchPages(
                                existing,
                                incoming,
                                args?.page ?? 1,
                                (ref) => ref.__ref,
                            );
                        },
                    },
                },
            },
            // Résultat externe (sans id) : jamais partagé entre deux queries.
            // La carte d'un catalogue et l'aperçu, fusion des deux, ont le
            // même ISBN sans avoir le même contenu.
            BookSearchResult: {
                keyFields: (object) =>
                    object.id ? `BookSearchResult:${object.id}` : false,
            },
        },
    }),
    credentials: "include",
    defaultOptions: {
        // Hybride : le cache sert d'abord (navigation instantanée), puis
        // rafraîchissement réseau en arrière-plan. Les vues à fraîcheur
        // critique (whoami, bannières, admin, favoris) conservent un
        // `fetchPolicy: "network-only"` explicite au niveau de leur hook.
        watchQuery: {
            fetchPolicy: "cache-and-network",
            nextFetchPolicy: "cache-first",
        },
        query: {
            fetchPolicy: "cache-first",
        },
    },
});
