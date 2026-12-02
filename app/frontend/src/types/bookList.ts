import { Book } from "./book";
import { User } from "./user";

export interface BookList {
    id: string;
    name: string;
    description: string | null;
    isPrivate: boolean;
    itemCount: number;
    /** Jusqu'à trois couvertures, dans l'ordre de la liste. */
    previewCovers: string[];
    isMine: boolean;
    owner: Pick<User, "id" | "userName" | "avatar">;
    createdAt: string;
    updatedAt: string;
    /** Présent quand la requête le demande (dialogue d'ajout). */
    containsBook?: boolean;
    /** XP accordée par la modification (réponse de `updateBookList`). */
    xpGained?: number | null;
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
