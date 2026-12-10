import type { ReportReason } from "./moderation";
import { Book } from "./book";
import { User } from "./user";

export type BookListPreviewBook = Pick<Book, "id" | "title" | "coverUrl"> & {
    author: Pick<Book["author"], "id" | "firstname" | "lastname">;
};

export interface BookList {
    id: string;
    name: string;
    description: string | null;
    isPrivate: boolean;
    itemCount: number;
    /** Les trois premiers livres, pour la mosaïque et les vignettes. */
    previewBooks: BookListPreviewBook[];
    isMine: boolean;
    owner: Pick<User, "id" | "userName" | "avatar">;
    createdAt: string;
    updatedAt: string;
    /** Présent quand la requête le demande (dialogue d'ajout). */
    containsBook?: boolean;
    /** XP accordée par la modification (réponse de `updateBookList`). */
    xpGained?: number | null;
    /** Motif d'un masquage, lu seulement par l'auteur et l'équipe. */
    moderationReason?: ReportReason | null;
}

export interface BookListItem {
    id: string;
    position: number;
    note: string | null;
    book: Book;
}

export interface BookListsResult {
    items: BookList[];
    total: number;
}

export interface BookListItemsResult {
    items: BookListItem[];
    total: number;
}

export interface SetBookInListsResult {
    lists: BookList[];
    xpGained: number;
}

export interface CreateBookListInput {
    name: string;
    description?: string | null;
    isPrivate?: boolean;
}

export type UpdateBookListInput = Partial<CreateBookListInput>;

export interface UpdateBookListItemInput {
    note?: string | null;
}

export interface ListVisibilityBadgeProps {
    isPrivate: boolean;
    /** Posé sur la mosaïque (fond d'encre) plutôt qu'en ligne. */
    overlay?: boolean;
}

export interface BookListPreviewProps {
    books: BookListPreviewBook[];
}

export interface BookListCardProps {
    list: BookList;
}

export interface BookListLinkRowProps {
    list: BookList;
    /** Badge « Pour moi seul » : seulement pour le propriétaire. */
    showVisibility?: boolean;
}

export interface BookListFormValues {
    name: string;
    description: string;
    isPrivate: boolean;
}

export interface BookListFormDialogProps {
    isOpen: boolean;
    onClose: () => void;
    /** Liste à modifier ; création si absente. */
    list?: BookList;
}

/** Livre à ranger, tel que le montrent le dialogue et son déclencheur. */
export interface AddToListBook {
    id: string;
    title: string;
    coverUrl?: string | null;
    author: string;
}

export interface AddToListDialogProps {
    isOpen: boolean;
    onClose: () => void;
    book: AddToListBook;
}

export interface AddToListButtonProps {
    book: AddToListBook;
    /** `icon` : bouton carré des cartes de la bibliothèque. */
    variant?: "full" | "icon";
    className?: string;
}

export interface BookListsForBookProps {
    bookId: string;
}

export interface BookListItemRowProps {
    item: BookListItem;
    /** Rang affiché (1, 2, 3…), d'après l'ordre plutôt que `position`. */
    rank: number;
    /** Propriétaire : flèches, mot et retrait. */
    editable: boolean;
    /** Statut du lecteur qui regarde (absent pour un visiteur). */
    showStatus: boolean;
    isFirst: boolean;
    isLast: boolean;
    busy: boolean;
    onMove: (delta: -1 | 1) => void;
    onEditNote: () => void;
    onRemove: () => void;
}

export interface BookListNoteDialogProps {
    isOpen: boolean;
    onClose: () => void;
    item: BookListItem;
}

export interface BookListNoteFormValues {
    note: string;
}

export interface BookListHeaderProps {
    list: BookList;
    onEdit: () => void;
    onDelete: () => void;
    /** Propriétaire ou admin (le serveur l'autorise aussi à l'admin). */
    canDelete: boolean;
}

export interface LibraryBookListsProps {
    lists: BookList[];
    loading: boolean;
    error?: Error;
    onRetry: () => void;
}

export interface BookListStatChipsProps {
    lists: BookList[];
}
export type LibraryView = "books" | "lists";

export interface ProfileBookListsProps {
    userId: string;
    userName: string;
    isOwnProfile: boolean;
}
