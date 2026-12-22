import type { ReportReason } from "./moderation";
// Miroir de l'enum backend (ne pas importer depuis app/backend :
// cela aspire les entités TypeORM décorées dans la compilation frontend).
export type UserRole = "user" | "moderator" | "admin";

export interface Title {
    id: string;
    label: string;
    iconKey: string;
}

export interface User {
    id: string;
    userName: string;
    email: string;
    password: string;
    role: UserRole;
    created_at: string;
    updated_at: string;
    createdAt?: string;
    level: number;
    xp: number;
    /** XP qui manque pour le niveau suivant (back) ; null au niveau maximal. */
    xpForNextLevel?: number | null;
    avatar: string | null;
    banner: string | null;
    bio: string | null;
    /** Bibliothèque partagée sur le profil (privée par défaut). */
    isLibraryPublic?: boolean;
    title: Title | null;
    followerCount?: number;
    followingCount?: number;
    isFollowedByMe?: boolean;
    /** Motif d'un masquage du profil, lu seulement par lui-même et l'équipe. */
    profileModerationReason?: ReportReason | null;
}

export type UserActionType =
    | "BOOK_ADDED"
    | "AUTHOR_ADDED"
    | "BOOK_ADDED_TO_LIBRARY"
    | "BOOK_FINISHED"
    | "BOOK_RECOMMENDED"
    | "REVIEW_CREATED"
    | "DETAILED_REVIEW_BONUS"
    | "REVIEW_VOTED_HELPFUL"
    | "BOOK_IMPORTED"
    | "BOOK_COMPLETED"
    | "AUTHOR_COMPLETED"
    | "READING_GOAL_REACHED"
    | "READING_DAY"
    | "READING_STREAK"
    | "READING_NOTE_SHARED"
    | "QUOTE_ADDED"
    | "QUOTE_LIKE_RECEIVED"
    | "QUOTE_SHARED"
    | "BOOK_LIST_PUBLISHED"
    | "BOOK_LIST_SHARED"
    | "LIBRARY_IMPORTED";

export interface UserAction {
    type: UserActionType;
    xp: number;
    createdAt: string;
    metadata: string | null;
    /** Famille de l'action, classée par le back (icône du journal). */
    category: ActivityKind;
}

/**
 * Catégorie visuelle d'une action - détermine l'icône et le libellé court
 * affichés dans le journal de profil et le fil d'activité.
 */
export type ActivityKind =
    "added" | "finished" | "review" | "author" | "reco" | "complete";

export interface FeedActor {
    id: string;
    userName: string;
    avatar: string | null;
    level: number;
}

export interface FeedEntry {
    id: string;
    type: UserActionType;
    /** Famille de l'action, classée par le back (icône et filtre). */
    category: ActivityKind;
    metadata: string | null;
    targetId: string | null;
    /** Texte d'une note de lecture partagée (READING_NOTE_SHARED). */
    note?: string | null;
    createdAt: string;
    actor: FeedActor;
}

export interface UserAuth {
    userName: string;
    email: string;
    password: string;
    role: UserRole;
}

export type UserSignUp = UserAuth;
export type UserSignIn = Pick<UserAuth, "email" | "password">;
export type UserSignForm = UserSignUp | UserSignIn;

/** Valeurs du formulaire d'inscription (champs `confirmPassword` et `acceptTerms` côté front uniquement). */
export type UserSignUpForm = UserSignUp & {
    confirmPassword: string;
    acceptTerms: boolean;
};

/**
 * Compteurs du profil (query `userProfileStats`), calculés par le serveur
 * depuis les données. `finished` vaut null quand la bibliothèque est cachée
 * au visiteur : affiché « Privé ».
 */
export type ProfileStats = {
    added: number;
    finished: number | null;
    reviews: number;
    authors: number;
    recommendations: number;
};

/** Props de la grille de statistiques du profil. */
export interface ProfileStatsProps {
    stats: ProfileStats;
}
