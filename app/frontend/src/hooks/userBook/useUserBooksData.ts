import { useQuery } from "@apollo/client";
import { useState } from "react";
import { UseUserBooksOptions } from "@/types/types";
import { useSearchParams } from "react-router-dom";
import { usePageParam } from "@/hooks/pagination/usePageParam";
import { STATUS_PARAM } from "@/lib/listNavigation";
import { GET_USER_BOOKS } from "@/graphql/user/userBook";
import {
    formatLabelMap,
    languageLabelMap,
    languageLabelToCode,
    parseStatusParam,
    statusLabelMap,
} from "@/lib/filterMaps";

/**
 * Hook to fetch and manage a list of user books with pagination and label-based filters.
 *
 * @description
 * Uses Apollo Client's `useQuery` to fetch the user's books from the GraphQL API.
 * It supports:
 * - Pagination
 * - Text search (via `search` query param in the URL)
 * - Category filtering (via `categoryId` query param in the URL)
 * - Status filtering (via `status` query param in the URL)
 * - Rating range filtering (via `ratingRange` state)
 * - Label-based UI filters that are translated to API filters:
 *    • Format → GraphQL `format` (derived from `formatLabelMap`)
 *    • Language → GraphQL `language` (derived from `languageLabelMap`)
 *
 * The hook expects you to manage a single `string[]` of labels in your UI and pass it to `setFilters`.
 * Internally, those labels are mapped to the API variables.
 *
 * Accepted label values (examples):
 * - Format: "Livre relié", "Livre broché", "Livre de poche"
 * - Language: "Français", "Anglais", "Espagnol", "Allemand", "Italien"
 * - Status: "À lire", "En cours", "Lu", "En pause"
 *
 * Usage modes control page size:
 * - `home`   → 12 items per page
 * - `library`→ 24 items per page
 *
 * @param {UseUserBooksOptions} mode - UI mode that drives pagination size (`home` | `library`).
 *
 * @returns {Object} An object with:
 * @property {Book[]} userBooks - The list of books for the current page (empty while loading).
 * @property {boolean} isLoadingUserBooks - Loading state of the query.
 * @property {Error | undefined} userBooksError - GraphQL error, if any.
 * @property {number} currentPage - Current page number (1-based).
 * @property {(page: number) => void} setCurrentPage - Setter to change the page.
 * @property {{ library: number; home: number }} PER_PAGE - Page sizes by mode.
 * @property {number} totalCount - Total number of books matching active filters.
 * @property {(filters: string[]) => void} setFilters - Setter that accepts a `string[]` of labels (see lists above).
 *
 * @example
 * ```tsx
 * const {
 *   userBooks,
 *   isLoadingUserBooks,
 *   userBooksError,
 *   currentPage,
 *   setCurrentPage,
 *   totalCount,
 *   PER_PAGE,
 *   setFilters,
 *   ratingRange,
 *   setRatingRange,
 * } = useUserBooksData({ mode: "library" });
 *
 * // Set filters using labels only:
 * useEffect(() => {
 *   setFilters([
 *     "Livre broché",   // format → format: ["paperback"]
 *     "Français",       // language → language: "fr"
 *     "En cours",       // status → status: ["reading"]
 *   ]);
 * }, [setFilters]);
 *
 * if (isLoadingUserBooks) return <p>Loading...</p>;
 * if (userBooksError) return <p>Error: {userBooksError.message}</p>;
 *
 * return (
 *   <div>
 *     <h1>User Books ({totalCount})</h1>
 *     <ul>
 *       {userBooks.map((b) => (
 *         <li key={b.id}>{b.title}</li>
 *       ))}
 *     </ul>
 *     <button
 *       disabled={userBooks.length < PER_PAGE.library}
 *       onClick={() => setCurrentPage(currentPage + 1)}
 *     >
 *       Next Page
 *     </button>
 *   </div>
 * );
 * ```
 */

const PER_PAGE = { library: 24, home: 12 } as const;
/** Paramètre d'URL du filtre par liste (`?liste=<id>`). */
export const LIST_PARAM = "liste";

export function useUserBooksData({ mode, userId }: UseUserBooksOptions) {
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

    // Le statut vit dans l'URL, comme la page : il survit au retour d'une fiche.
    const status = parseStatusParam(searchParams.get(STATUS_PARAM));
    // Filtre « liste » de la bibliothèque, lui aussi dans l'URL.
    const listId =
        mode === "library"
            ? searchParams.get(LIST_PARAM) || undefined
            : undefined;

    const {
        data: userBooksData,
        loading: isLoadingUserBooks,
        error: userBooksError,
    } = useQuery(GET_USER_BOOKS, {
        variables: {
            filters: {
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
                status: status ? [status] : undefined,
                listId,
            },
            userId,
        },
    });

    return {
        userBooks: userBooksData?.userBooks.userBooks || [],
        isLoadingUserBooks,
        userBooksError,
        currentPage,
        setCurrentPage,
        PER_PAGE,
        totalCount: userBooksData?.userBooks.totalCount ?? 0,
        filters,
        setFilters,
        statusLabelMap,
    };
}
