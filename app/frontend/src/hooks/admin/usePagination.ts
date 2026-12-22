import { useState } from "react";
import { pageSlice } from "@/lib/listNavigation";

/**
 * Pagination des tableaux du panel admin dont la liste est déjà chargée. La
 * page se remet à 1 depuis l'appelant (recherche, filtre), d'où `setPage`.
 */
export function usePagination<T>(items: T[], perPage = 20) {
    const [wanted, setPage] = useState(1);
    const { items: slice, page } = pageSlice(items, wanted, perPage);
    return { page, setPage, slice, perPage };
}
