import { User } from "./user";

export type QuoteSort = "LIKES" | "RECENT";

export interface Quote {
    id: string;
    text: string;
    page: number | null;
    isPrivate: boolean;
    hasSpoiler: boolean;
    likeCount: number;
    likedByMe: boolean;
    isMine: boolean;
    createdAt: string;
    updatedAt: string;
    /** Null quand le compte de l'auteur a été effacé. */
    author: Pick<User, "id" | "userName" | "avatar"> | null;
    book: { id: string; title: string };
    /** XP accordée par l'ajout (réponse de `addQuote` seulement). */
    xpGained?: number | null;
}

export interface QuotesResult {
    items: Quote[];
    total: number;
}

export interface QuoteFormValues {
    text: string;
    page: string;
    isPrivate: boolean;
    hasSpoiler: boolean;
}

export interface CreateQuoteInput {
    bookId: string;
    text: string;
    page?: number | null;
    isPrivate?: boolean;
    hasSpoiler?: boolean;
}

export type UpdateQuoteInput = Omit<CreateQuoteInput, "bookId">;

export interface QuoteLikeResult {
    likeCount: number;
    likedByMe: boolean;
}
