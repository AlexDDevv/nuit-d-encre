import { UserActionType } from "../types/types";

export const ActionXPMap: Record<UserActionType, number> = {
    [UserActionType.BOOK_ADDED]: 50,
    [UserActionType.AUTHOR_ADDED]: 30,
    [UserActionType.BOOK_ADDED_TO_LIBRARY]: 30,
    [UserActionType.BOOK_FINISHED]: 70,
    [UserActionType.BOOK_RECOMMENDED]: 50,
    [UserActionType.REVIEW_CREATED]: 100,
    [UserActionType.DETAILED_REVIEW_BONUS]: 50,
    [UserActionType.REVIEW_VOTED_HELPFUL]: 20,
    [UserActionType.BOOK_IMPORTED]: 30,
    [UserActionType.BOOK_COMPLETED]: 50,
    [UserActionType.AUTHOR_COMPLETED]: 50,
    // Montant réel calculé selon l'objectif (readingGoalXp), passé en `xp`.
    [UserActionType.READING_GOAL_REACHED]: 0,
    [UserActionType.READING_DAY]: 5,
    [UserActionType.READING_STREAK]: 50,
    [UserActionType.READING_NOTE_SHARED]: 0,
    [UserActionType.QUOTE_ADDED]: 20,
    [UserActionType.QUOTE_LIKE_RECEIVED]: 5,
    [UserActionType.QUOTE_SHARED]: 0,
    [UserActionType.BOOK_LIST_PUBLISHED]: 20,
    [UserActionType.BOOK_LIST_SHARED]: 0,
    [UserActionType.LIBRARY_IMPORTED]: 100,
};
