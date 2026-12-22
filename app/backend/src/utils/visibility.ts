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
    UserActionType.LIBRARY_IMPORTED,
];

/** Admin ou modérateur : l'équipe qui traite les signalements. */
export function isStaff(viewer: User | null | undefined): boolean {
    return viewer?.role === Roles.Admin || viewer?.role === Roles.Moderator;
}

/**
 * Un contenu masqué par la modération n'est lu que par son auteur et
 * l'équipe ; un contenu non masqué, par tous (sous ses autres règles).
 */
export function canViewModerated(
    viewer: User | null | undefined,
    ownerId: string | null | undefined,
    content: { moderatedAt?: Date | null },
): boolean {
    if (!content.moderatedAt || isStaff(viewer)) return true;
    return !!viewer && !!ownerId && viewer.id === ownerId;
}

/**
 * Condition SQL équivalente à `canViewModerated` pour une liste de contenus
 * (`alias` = alias de l'entité, `ownerColumn` = colonne de son auteur), à
 * poser en `andWhere`. `null` : aucun filtre (équipe de modération).
 */
export function moderationVisibility(
    viewer: User | null | undefined,
    alias: string,
    ownerColumn = "userId",
): { sql: string; params: Record<string, unknown> } | null {
    if (isStaff(viewer)) return null;
    if (!viewer) return { sql: `${alias}.moderatedAt IS NULL`, params: {} };
    return {
        sql: `(${alias}.moderatedAt IS NULL OR ${alias}.${ownerColumn} = :moderationViewerId)`,
        params: { moderationViewerId: viewer.id },
    };
}

/** Condition de visibilité à poser en `andWhere` ; `null` : aucun filtre. */
export type VisibilityCondition = {
    sql: string;
    params: Record<string, unknown>;
} | null;

/** Pose les conditions de visibilité non nulles sur la requête. */
export function andWhereVisible<T extends object>(
    qb: SelectQueryBuilder<T>,
    ...conditions: VisibilityCondition[]
): SelectQueryBuilder<T> {
    for (const condition of conditions) {
        if (condition) qb.andWhere(condition.sql, condition.params);
    }
    return qb;
}

/** Contenus jamais masqués : agrégats et vitrines, identiques pour tous. */
export const notModerated = (alias: string) => `${alias}.moderatedAt IS NULL`;

/**
 * Actions du fil qui citent un contenu masquable (`targetId` = id du
 * contenu), avec la table de ce contenu.
 */
export const MODERATED_ACTION_TABLES: Partial<Record<UserActionType, string>> =
    {
        [UserActionType.REVIEW_CREATED]: "book_review",
        [UserActionType.DETAILED_REVIEW_BONUS]: "book_review",
        [UserActionType.QUOTE_SHARED]: "quote",
        [UserActionType.BOOK_LIST_SHARED]: "book_list",
        [UserActionType.READING_NOTE_SHARED]: "reading_session",
    };

/**
 * Condition SQL qui retire les actions dont le contenu est masqué. Filtre à
 * la lecture (le masquage est réversible) ; l'auteur garde les siennes.
 */
function moderatedActionsHidden(
    actionAlias: string,
    userAlias: string,
    viewer: User | null | undefined,
): string {
    const masked = Object.entries(MODERATED_ACTION_TABLES).map(
        ([type, table]) =>
            `(${actionAlias}.type = '${type}' AND EXISTS (SELECT 1 FROM "${table}" moderated WHERE moderated.id::text = ${actionAlias}.targetId AND moderated."moderatedAt" IS NOT NULL))`,
    );
    const own = viewer ? ` OR ${userAlias}.id = :moderationViewerId` : "";
    return `(NOT (${masked.join(" OR ")})${own})`;
}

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
    if (!isStaff(viewer)) {
        qb.andWhere(moderatedActionsHidden(actionAlias, userAlias, viewer), {
            moderationViewerId: viewer?.id,
        });
    }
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
    session: Pick<ReadingSession, "isShared"> & {
        moderatedAt?: Date | null;
    },
): boolean {
    if (viewer && (viewer.id === owner.id || viewer.role === Roles.Admin)) {
        return true;
    }
    return (
        canViewLibrary(viewer, owner) &&
        session.isShared &&
        canViewModerated(viewer, owner.id, session)
    );
}

/**
 * Le visiteur peut-il lire la citation ? Masquée : auteur et équipe seuls.
 * Sinon publique pour tous (indépendamment
 * de `isLibraryPublic`, comme une critique) ; « pour moi seul » réservée à
 * son auteur et à l'admin.
 */
export function canViewQuote(
    viewer: User | null | undefined,
    quote: {
        isPrivate: boolean;
        user: Pick<User, "id"> | null;
        moderatedAt?: Date | null;
    },
): boolean {
    if (!canViewModerated(viewer, quote.user?.id, quote)) return false;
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
 * Une liste masquée n'est lisible que par son auteur et l'équipe. Une liste
 * « pour moi seul » n'est lisible que par son propriétaire et
 * l'admin ; une liste publique l'est par tous, visiteurs compris.
 */
export function canViewBookList(
    viewer: User | null | undefined,
    list: {
        isPrivate: boolean;
        user: Pick<User, "id">;
        moderatedAt?: Date | null;
    },
): boolean {
    if (!canViewModerated(viewer, list.user.id, list)) return false;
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
