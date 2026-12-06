import PageTitle from "@/components/UI/PageTitle";
import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@apollo/client";
import {
    GET_USER_PROFILE,
    GET_USER_ACTIONS,
    GET_USER_PROFILE_STATS,
} from "@/graphql/user/profile";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { User, UserAction } from "@/types/types";
import ProfileHero from "@/components/sections/profile/ProfileHero";
import ProfileProgression from "@/components/sections/profile/ProfileProgression";
import ProfileStats from "@/components/sections/profile/ProfileStats";
import ReadingGoalCard from "@/components/sections/profile/readingGoal/ReadingGoalCard";
import {
    YearInReviewBanner,
    YearInReviewLink,
} from "@/components/sections/profile/YearInReviewEntry";
import FavoriteBooks from "@/components/sections/profile/FavoriteBooks";
import ProfileQuotes from "@/components/sections/profile/ProfileQuotes";
import ProfileBookLists from "@/components/sections/profile/ProfileBookLists";
import ProfileActivity from "@/components/sections/profile/ProfileActivity";
import EditProfileModal from "@/components/sections/profile/EditProfileModal";
import { Ornament } from "@/components/sections/profile/ProfileUI";

export default function UserProfile() {
    const { id } = useParams<{ id: string }>();
    const { user: currentUser } = useAuthContext();

    const profileId = id ?? currentUser?.id;
    const isOwner = !id || id === currentUser?.id;

    const [editOpen, setEditOpen] = useState(false);

    const { data: profileData, loading } = useQuery(GET_USER_PROFILE, {
        variables: { id: profileId },
        skip: !profileId,
    });

    const { data: actionsData } = useQuery(GET_USER_ACTIONS, {
        variables: { id: profileId },
        skip: !profileId,
    });

    const { data: statsData } = useQuery(GET_USER_PROFILE_STATS, {
        variables: { id: profileId },
        skip: !profileId,
    });

    const fetched = profileData?.getUserProfile;
    const profileUser: User | undefined =
        isOwner && currentUser
            ? { ...currentUser, ...(fetched ?? {}) }
            : fetched;

    const actions: UserAction[] = useMemo(
        () => actionsData?.userActionsByUser ?? [],
        [actionsData],
    );
    const stats = statsData?.userProfileStats;

    if (loading && !profileUser) {
        return (
            <div className="text-muted-foreground p-8 text-center">
                Chargement…
            </div>
        );
    }
    if (!profileUser) {
        return (
            <div className="text-error p-8 text-center">Profil introuvable</div>
        );
    }

    const reviewSubject = {
        id: profileUser.id,
        userName: profileUser.userName,
        isOwner,
        isLibraryPublic: Boolean(profileUser.isLibraryPublic),
        createdAt: profileUser.createdAt,
    };

    return (
        <section className="mx-auto w-full max-w-5xl">
            <PageTitle>
                {isOwner ? "Votre profil" : `Profil de ${profileUser.userName}`}
            </PageTitle>
            {!isOwner && (
                <div className="text-muted-foreground tracking-caps mb-4 flex items-center justify-center gap-3 text-xs uppercase">
                    <Ornament width="w-8" />
                    Lecture seule · vous visitez ce profil
                    <Ornament width="w-8" />
                </div>
            )}

            <div className="flex flex-col gap-6 md:gap-7">
                <YearInReviewBanner {...reviewSubject} />

                <ProfileHero
                    user={profileUser}
                    isOwner={isOwner}
                    onOpenEdit={() => setEditOpen(true)}
                />

                <ProfileProgression user={profileUser} />

                <ReadingGoalCard
                    userId={profileUser.id}
                    userName={profileUser.userName}
                    isOwner={isOwner}
                />

                <YearInReviewLink {...reviewSubject} />

                {stats && <ProfileStats stats={stats} />}

                <div className="grid grid-cols-1 gap-6 md:gap-7 lg:grid-cols-[1.05fr_1fr]">
                    <FavoriteBooks
                        userId={profileUser.id}
                        isOwner={isOwner}
                        editing={isOwner}
                    />
                    <ProfileActivity actions={actions} />
                </div>

                <ProfileBookLists
                    userId={profileUser.id}
                    userName={profileUser.userName}
                    isOwnProfile={isOwner}
                />

                <ProfileQuotes userId={profileUser.id} isOwnProfile={isOwner} />
            </div>

            <footer className="mt-12 flex flex-col items-center gap-3 pb-6 text-center">
                <Ornament />
                <p className="text-muted-foreground/75 font-quote max-w-md text-base italic">
                    « On n'habite pas un pays, on habite une langue. » - et, la
                    nuit venue, une bibliothèque.
                </p>
            </footer>

            {editOpen && isOwner && (
                <EditProfileModal
                    user={profileUser}
                    onClose={() => setEditOpen(false)}
                />
            )}
        </section>
    );
}
