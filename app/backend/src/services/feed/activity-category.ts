import { registerEnumType } from "type-graphql";
import { UserActionType } from "../../types/types";

/** Familles d'action du fil, dans l'ordre des filtres. */
export const ACTIVITY_CATEGORIES = [
    "added",
    "finished",
    "review",
    "reco",
    "author",
    "complete",
] as const;

export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

/** Familles en enum GraphQL : une valeur inconnue est refusée par l'API. */
export const ActivityCategoryEnum = Object.fromEntries(
    ACTIVITY_CATEGORIES.map((category) => [category, category]),
) as { [K in ActivityCategory]: K };

registerEnumType(ActivityCategoryEnum, { name: "ActivityCategory" });

/**
 * Famille de chaque action : icône d'une entrée du fil et filtre par
 * catégorie (`activityFeed(category)`), seule source de ce classement.
 */
export const ACTION_CATEGORY: Record<UserActionType, ActivityCategory> = {
    [UserActionType.BOOK_ADDED]: "added",
    [UserActionType.BOOK_ADDED_TO_LIBRARY]: "added",
    [UserActionType.BOOK_IMPORTED]: "added",
    [UserActionType.BOOK_LIST_SHARED]: "added",
    [UserActionType.BOOK_LIST_PUBLISHED]: "added",
    [UserActionType.LIBRARY_IMPORTED]: "added",
    [UserActionType.BOOK_FINISHED]: "finished",
    [UserActionType.READING_GOAL_REACHED]: "finished",
    [UserActionType.READING_STREAK]: "finished",
    [UserActionType.READING_DAY]: "finished",
    [UserActionType.BOOK_COMPLETED]: "complete",
    [UserActionType.AUTHOR_COMPLETED]: "complete",
    [UserActionType.REVIEW_CREATED]: "review",
    [UserActionType.DETAILED_REVIEW_BONUS]: "review",
    [UserActionType.READING_NOTE_SHARED]: "review",
    [UserActionType.QUOTE_SHARED]: "review",
    [UserActionType.QUOTE_ADDED]: "review",
    [UserActionType.QUOTE_LIKE_RECEIVED]: "review",
    [UserActionType.REVIEW_VOTED_HELPFUL]: "reco",
    [UserActionType.BOOK_RECOMMENDED]: "reco",
    [UserActionType.AUTHOR_ADDED]: "author",
};

/** Types d'action d'une famille, pour le `IN` du filtre. */
export function actionTypesIn(category: ActivityCategory): UserActionType[] {
    return (Object.keys(ACTION_CATEGORY) as UserActionType[]).filter(
        (type) => ACTION_CATEGORY[type] === category,
    );
}
