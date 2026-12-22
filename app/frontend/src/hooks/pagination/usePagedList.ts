import { useRef, useState } from "react";
import { pageSlice } from "@/lib/listNavigation";

/**
 * Pagine une liste déjà chargée. `listRef`, posé sur la section, ramène son
 * début à l'écran quand la page change (le pied de liste est en bas).
 */
export function usePagedList<T>(items: T[], perPage: number) {
    const [page, setPage] = useState(1);
    const listRef = useRef<HTMLElement>(null);
    const slice = pageSlice(items, page, perPage);

    return {
        items: slice.items,
        listRef,
        pager: {
            from: slice.from,
            to: slice.to,
            page: slice.page,
            total: items.length,
            perPage,
            onPageChange: (next: number) => {
                setPage(next);
                listRef.current?.scrollIntoView({ block: "start" });
            },
        },
    };
}
