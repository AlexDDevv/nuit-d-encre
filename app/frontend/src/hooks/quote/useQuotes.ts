import { useState } from "react";
import { useQuery } from "@apollo/client";
import {
    GET_BOOK_QUOTES,
    GET_MY_BOOK_QUOTES,
    GET_USER_QUOTES,
} from "@/graphql/book/quote";
import { Quote, QuoteSort, QuotesResult } from "@/types/types";

const PAGE_SIZE = 10;
/** Plafond de `MAX_PAGE_SIZE` côté back. */
const MAX_LIMIT = 100;

/**
 * « Voir plus » agrandit la première page plutôt que d'en demander une
 * suivante : pas de fusion de cache, et le tri reste cohérent après un like.
 */
function useGrowingLimit() {
    const [limit, setLimit] = useState(PAGE_SIZE);
    return {
        limit,
        grow: () => setLimit((l) => Math.min(l + PAGE_SIZE, MAX_LIMIT)),
        canGrow: limit < MAX_LIMIT,
    };
}

/** Citations visibles d'un livre (les miennes privées comprises). */
export function useBookQuotes(bookId: string, sort: QuoteSort) {
    const { limit, grow, canGrow } = useGrowingLimit();
    const { data, loading, error } = useQuery<{ bookQuotes: QuotesResult }>(
        GET_BOOK_QUOTES,
        { variables: { bookId, sort, limit }, skip: !bookId },
    );
    const quotes = data?.bookQuotes.items ?? [];
    const total = data?.bookQuotes.total ?? 0;
    return {
        quotes,
        total,
        loading,
        error,
        loadMore: grow,
        hasMore: canGrow && quotes.length < total,
    };
}

/** Citations d'un lecteur : publiques, ou toutes pour lui-même. */
export function useUserQuotes(userId: string | undefined) {
    const { limit, grow, canGrow } = useGrowingLimit();
    const { data, loading } = useQuery<{ userQuotes: QuotesResult }>(
        GET_USER_QUOTES,
        { variables: { userId, limit }, skip: !userId },
    );
    const quotes = data?.userQuotes.items ?? [];
    const total = data?.userQuotes.total ?? 0;
    return {
        quotes,
        total,
        loading,
        loadMore: grow,
        hasMore: canGrow && quotes.length < total,
    };
}

/** Mes citations d'un livre (« Ma lecture » et onglet « Mes citations »). */
export function useMyBookQuotes(bookId: string) {
    const { data, loading } = useQuery<{ myBookQuotes: Quote[] }>(
        GET_MY_BOOK_QUOTES,
        { variables: { bookId }, skip: !bookId },
    );
    return { quotes: data?.myBookQuotes ?? [], loading };
}
