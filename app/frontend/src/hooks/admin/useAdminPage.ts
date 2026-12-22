import { DocumentNode, useQuery } from "@apollo/client";
import { useEffect, useState } from "react";

/** Lignes par page des listes paginées par le serveur. */
export const ADMIN_PAGE_SIZE = 20;

/**
 * Liste du panel paginée par le serveur : la query reçoit `data` (`page`,
 * `limit`, `search`) et renvoie sous `field` les lignes et leur nombre total.
 * La page précédente reste affichée pendant le chargement de la suivante.
 */
export function useAdminPage<T>(
    query: DocumentNode,
    field: string,
    search?: string,
) {
    const [page, setPage] = useState(1);
    const { data, previousData, error, refetch } = useQuery<
        Record<string, { items: T[]; totalCount: number }>
    >(query, {
        variables: {
            data: {
                page,
                limit: ADMIN_PAGE_SIZE,
                ...(search ? { search } : {}),
            },
        },
    });
    const result = (data ?? previousData)?.[field];
    const totalCount = result?.totalCount ?? 0;
    const lastPage = Math.max(1, Math.ceil(totalCount / ADMIN_PAGE_SIZE));

    // Dernière ligne de la dernière page supprimée : la page n'existe plus.
    useEffect(() => {
        if (data && page > lastPage) setPage(lastPage);
    }, [data, page, lastPage]);

    return {
        rows: result?.items ?? [],
        totalCount,
        page,
        setPage,
        loading: !result && !error,
        error,
        refetch,
    };
}
