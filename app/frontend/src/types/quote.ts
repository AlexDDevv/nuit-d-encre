import type { ReportReason } from "./moderation";
import { User } from "./user";

export type QuoteSort = "LIKES" | "RECENT";

/** Onglets de la section citations : les deux tris, puis mon recueil. */
export type QuoteTab = QuoteSort | "MINE";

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
    book: { id: string; title: string; pageCount: number };
    /** Motif d'un masquage, lu seulement par l'auteur et l'équipe. */
    moderationReason?: ReportReason | null;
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

export interface QuoteFormDialogProps {
    isOpen: boolean;
    onClose: () => void;
    book: { id: string; title: string; pageCount: number };
    /** Page proposée à la création (séance du carnet). */
    initialPage?: number | null;
    /** Citation à modifier ; création si absente. */
    quote?: Quote;
}

export interface QuoteCardProps {
    quote: Quote;
    onEdit?: (quote: Quote) => void;
    /** Affiche le titre du livre (liste du profil). */
    showBook?: boolean;
}

export interface QuoteLikeButtonProps {
    quote: Quote;
}

export interface BookQuotesProps {
    book: { id: string; title: string; pageCount: number };
}

export interface MyQuotesProps {
    book: { id: string; title: string; pageCount: number };
}

export interface ProfileQuotesProps {
    userId: string;
    isOwnProfile: boolean;
}
