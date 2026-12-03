import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePageParam } from "@/hooks/pagination/usePageParam";
import {
    formatLabelMap,
    languageLabelMap,
    languageLabelToCode,
} from "@/lib/filterMaps";
import { UseBooksMode } from "@/types/types";

export const PER_PAGE = { library: 24, home: 12 } as const;

/**
 * Filtres communs au catalogue et à la bibliothèque : page et recherche dans
 * l'URL, catégorie, formats et langue choisis par libellé, traduits en
 * variables `filters` de GraphQL.
 */
export function useCatalogFilters(mode: UseBooksMode["mode"]) {
    const [searchParams] = useSearchParams();
    const [currentPage, setCurrentPage] = usePageParam();
    const [filters, setFilters] = useState<string[]>([]);

    const limit = mode === "library" ? PER_PAGE.library : PER_PAGE.home;
    const categoryId = searchParams.get("categoryId");
    const selectedFormat = filters.filter((f) =>
        Object.values(formatLabelMap).includes(f),
    );
    const selectedLanguage = filters.find((f) =>
        Object.values(languageLabelMap).includes(f),
    );

    return {
        searchParams,
        currentPage,
        setCurrentPage,
        filters,
        setFilters,
        queryFilters: {
            page: currentPage,
            limit,
            search: searchParams.get("search") || "",
            categoryIds: categoryId ? [categoryId] : [],
            format: selectedFormat.map(
                (label) =>
                    Object.entries(formatLabelMap).find(
                        ([, v]) => v === label,
                    )?.[0],
            ),
            language: selectedLanguage
                ? languageLabelToCode[selectedLanguage]
                : undefined,
        },
    };
}
