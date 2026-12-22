import { gql } from "@apollo/client";

export const GET_USER_PROFILE = gql`
    query GetUserProfile($id: ID!) {
        getUserProfile(id: $id) {
            id
            userName
            avatar
            banner
            bio
            profileModerationReason
            isLibraryPublic
            level
            xp
            xpForNextLevel
            followerCount
            followingCount
            isFollowedByMe
            createdAt
            title {
                id
                label
                iconKey
            }
        }
        # Servi avec le profil : la frise lit ensuite le cache.
        titleLadder {
            id
            label
            minLevel
        }
    }
`;

export const GET_USER_ACTIONS = gql`
    query UserActionsByUser($id: ID!) {
        userActionsByUser(id: $id) {
            type
            category
            xp
            createdAt
            metadata
        }
    }
`;

export const GET_USER_PROFILE_STATS = gql`
    query UserProfileStats($id: ID!) {
        userProfileStats(id: $id) {
            added
            finished
            reviews
            authors
            recommendations
        }
    }
`;

export const GET_USER_FAVORITE_BOOKS = gql`
    query GetUserFavoriteBooks($userId: ID!) {
        getUserFavoriteBooks(userId: $userId) {
            id
            favoriteRank
            book {
                id
                title
                coverUrl
                author {
                    id
                    firstname
                    lastname
                }
            }
        }
    }
`;

export const UPDATE_PROFILE = gql`
    mutation UpdateProfile($data: UpdateProfileInput!) {
        updateProfile(data: $data) {
            id
            userName
            bio
            isLibraryPublic
        }
    }
`;

export const CHANGE_PASSWORD = gql`
    mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
        changePassword(
            currentPassword: $currentPassword
            newPassword: $newPassword
        )
    }
`;

/** Déconnecte tous les autres appareils, pas celui en cours. */
export const LOGOUT_OTHER_SESSIONS = gql`
    mutation LogoutOtherSessions {
        logoutOtherSessions
    }
`;

export const UPDATE_AVATAR = gql`
    mutation UpdateAvatar($data: String!) {
        updateAvatar(data: $data) {
            id
            avatar
        }
    }
`;

export const UPDATE_BANNER = gql`
    mutation UpdateBanner($data: String!) {
        updateBanner(data: $data) {
            id
            banner
        }
    }
`;

export const REMOVE_AVATAR = gql`
    mutation RemoveAvatar {
        removeAvatar {
            id
            avatar
        }
    }
`;

export const REMOVE_BANNER = gql`
    mutation RemoveBanner {
        removeBanner {
            id
            banner
        }
    }
`;

export const SET_FAVORITE_BOOK = gql`
    mutation SetFavoriteBook($userBookId: ID!, $rank: Int!) {
        setFavoriteBook(userBookId: $userBookId, rank: $rank) {
            id
            isFavorite
            favoriteRank
            book {
                id
                title
            }
        }
    }
`;

export const REMOVE_FAVORITE_BOOK = gql`
    mutation RemoveFavoriteBook($userBookId: ID!) {
        removeFavoriteBook(userBookId: $userBookId) {
            id
            isFavorite
            favoriteRank
        }
    }
`;

/** Paliers de la frise de progression (niveau 1 au niveau maximal). */
export const GET_TITLE_LADDER = gql`
    query TitleLadder {
        titleLadder {
            id
            label
            minLevel
        }
    }
`;
