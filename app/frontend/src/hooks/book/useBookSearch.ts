import { useState } from "react";
import { useQuery } from "@apollo/client";
import {
    SEARCH_BOOKS,
    SEARCH_EXTERNAL_BOOKS,
} from "@/graphql/book/book-search";
import { BookSearchResult, SearchPage } from "@/types/types";
import { SEARCH_PAGE_SIZE } from "@/lib/bookSearch";

/**
 * Recherche en deux temps : la base répond vite et s'affiche seule, les
 * catalogues externes (plus lents) arrivent ensuite. La base se pagine par
 * « Voir plus ».
 */
export function useBookSearch(query: string) {
    const skip = query.trim().length < 3;
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    const db = useQuery<{ searchBooks: SearchPage<BookSearchResult> }>(
        SEARCH_BOOKS,
        { variables: { query, page: 1 }, skip },
    );
    const external = useQuery<{ searchExternalBooks: BookSearchResult[] }>(
        SEARCH_EXTERNAL_BOOKS,
        { variables: { query }, skip },
    );

    const page = db.data?.searchBooks;
    const loadedPages = Math.ceil(
        (page?.results.length ?? 0) / SEARCH_PAGE_SIZE,
    );

    const loadMore = async () => {
        if (!page?.hasMore || isLoadingMore) return;
        setIsLoadingMore(true);
        try {
            await db.fetchMore({ variables: { query, page: loadedPages + 1 } });
        } finally {
            setIsLoadingMore(false);
        }
    };

    return {
        dbResults: page?.results ?? [],
        dbTotal: page?.totalCount ?? 0,
        hasMore: page?.hasMore ?? false,
        loadMore,
        isLoadingMore,
        externalResults: external.data?.searchExternalBooks ?? [],
        isSearchingDb: db.loading && !page,
        isSearchingExternal: external.loading && !external.data,
        searchError: db.error,
    };
}
