import { Brackets, SelectQueryBuilder } from "typeorm";
import { ReadingSession } from "../database/entities/user/reading-session";
import { User } from "../database/entities/user/user";
import { Roles, UserActionType } from "../types/types";

/**
 * Actions qui révèlent le contenu d'une bibliothèque. Elles ne sont visibles
 * des autres que si son propriétaire la partage (`User.isLibraryPublic`).
 * Les contributions publiques (critiques, recommandations, fiches) restent
 * toujours visibles.
 */
export const LIBRARY_ACTION_TYPES: readonly UserActionType[] = [
    UserActionType.BOOK_ADDED_TO_LIBRARY,
    UserActionType.BOOK_FINISHED,
    UserActionType.READING_GOAL_REACHED,
    UserActionType.READING_STREAK,
    UserActionType.READING_NOTE_SHARED,
];

/**
 * Actions qui servent seulement de journal d'XP : jamais affichées dans les
 * fils ni dans l'activité d'un profil, même au propriétaire ou à l'admin.
 */
export const SILENT_ACTION_TYPES: readonly UserActionType[] = [
    UserActionType.READING_DAY,
    UserActionType.QUOTE_ADDED,
    UserActionType.QUOTE_LIKE_RECEIVED,
    UserActionType.BOOK_LIST_PUBLISHED,
];

/** Le visiteur peut-il voir la bibliothèque (et son activité) du propriétaire ? */
export function canViewLibrary(
    viewer: User | null | undefined,
    owner: Pick<User, "id" | "isLibraryPublic">,
): boolean {
    if (owner.isLibraryPublic) return true;
    if (!viewer) return false;
    return viewer.id === owner.id || viewer.role === Roles.Admin;
}

/**
 * Restreint une requête sur `user_actions` aux actions visibles par le
 * visiteur : retire les actions de bibliothèque des comptes qui ne la
 * partagent pas, sauf les siennes. Règle appliquée à la lecture : basculer
 * le partage cache ou réaffiche aussi l'activité passée.
 *
 * @param actionAlias - alias de l'entité UserActions dans la requête.
 * @param userAlias - alias de la relation `user` jointe.
 */
export function onlyVisibleActions<T extends object>(
    qb: SelectQueryBuilder<T>,
    viewer: User | null | undefined,
    actionAlias: string,
    userAlias: string,
): SelectQueryBuilder<T> {
    qb.andWhere(`${actionAlias}.type NOT IN (:...silentActionTypes)`, {
        silentActionTypes: SILENT_ACTION_TYPES,
    });
    if (viewer?.role === Roles.Admin) return qb;
    return qb.andWhere(
        new Brackets((w) => {
            w.where(`${actionAlias}.type NOT IN (:...libraryActionTypes)`, {
                libraryActionTypes: LIBRARY_ACTION_TYPES,
            }).orWhere(`${userAlias}.isLibraryPublic = true`);
            if (viewer) {
                w.orWhere(`${userAlias}.id = :visibilityViewerId`, {
                    visibilityViewerId: viewer.id,
                });
            }
        }),
    );
}

/**
 * Le visiteur peut-il lire la note d'une session de lecture ? Le propriétaire
 * et l'admin toujours ; un tiers seulement si la note est partagée et la
 * bibliothèque visible.
 */
export function canViewSessionNote(
    viewer: User | null | undefined,
    owner: Pick<User, "id" | "isLibraryPublic">,
    session: Pick<ReadingSession, "isShared">,
): boolean {
    if (viewer && (viewer.id === owner.id || viewer.role === Roles.Admin)) {
        return true;
    }
    return canViewLibrary(viewer, owner) && session.isShared;
}

/**
 * Le visiteur peut-il lire la citation ? Publique pour tous (indépendamment
 * de `isLibraryPublic`, comme une critique) ; « pour moi seul » réservée à
 * son auteur et à l'admin.
 */
export function canViewQuote(
    viewer: User | null | undefined,
    quote: { isPrivate: boolean; user: Pick<User, "id"> | null },
): boolean {
    if (!quote.isPrivate) return true;
    if (!viewer) return false;
    return viewer.role === Roles.Admin || viewer.id === quote.user?.id;
}

/**
 * Condition SQL équivalente à `canViewQuote` pour une liste de citations
 * (`alias` = alias de l'entité Quote). `null` : aucun filtre (admin).
 */
export function quoteVisibility(
    viewer: User | null | undefined,
    alias: string,
): { sql: string; params: Record<string, unknown> } | null {
    if (viewer?.role === Roles.Admin) return null;
    if (!viewer) return { sql: `${alias}.isPrivate = false`, params: {} };
    return {
        sql: `(${alias}.isPrivate = false OR ${alias}.userId = :quoteViewerId)`,
        params: { quoteViewerId: viewer.id },
    };
}

/**
 * Une liste « pour moi seul » n'est lisible que par son propriétaire et
 * l'admin ; une liste publique l'est par tous, visiteurs compris.
 */
export function canViewBookList(
    viewer: User | null | undefined,
    list: { isPrivate: boolean; user: Pick<User, "id"> },
): boolean {
    if (!list.isPrivate) return true;
    if (!viewer) return false;
    return viewer.role === Roles.Admin || viewer.id === list.user.id;
}

/**
 * Condition SQL équivalente à `canViewBookList` pour une liste de listes
 * (`alias` = alias de l'entité BookList), à poser en `andWhere`. `null` :
 * aucun filtre (admin).
 */
export function bookListVisibility(
    viewer: User | null | undefined,
    alias: string,
): { sql: string; params: Record<string, unknown> } | null {
    if (viewer?.role === Roles.Admin) return null;
    if (!viewer) return { sql: `${alias}.isPrivate = false`, params: {} };
    return {
        sql: `(${alias}.isPrivate = false OR ${alias}.userId = :bookListViewerId)`,
        params: { bookListViewerId: viewer.id },
    };
}
