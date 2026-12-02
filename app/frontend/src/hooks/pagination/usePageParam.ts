import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { PAGE_PARAM, parsePageParam } from "@/lib/listNavigation";

/**
 * Page courante d'une liste, lue et écrite dans l'URL (`?page=`) : elle
 * survit au retour depuis une fiche (flèche du navigateur ou lien de retour)
 * et chaque changement de page est une entrée d'historique. La page 1 n'est
 * pas écrite.
 */
export function usePageParam() {
    const [searchParams, setSearchParams] = useSearchParams();
    const currentPage = parsePageParam(searchParams.get(PAGE_PARAM));

    const setCurrentPage = useCallback(
        (page: number) => {
            if (page === currentPage) return;
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (page > 1) next.set(PAGE_PARAM, String(page));
                else next.delete(PAGE_PARAM);
                return next;
            });
        },
        [currentPage, setSearchParams],
    );

    return [currentPage, setCurrentPage] as const;
}
