import { useRef, useState } from "react";
import FollowButton from "@/components/sections/profile/FollowButton";
import FollowListModal from "@/components/sections/profile/FollowListModal";
import { useMutation } from "@apollo/client";
import {
    FaPen,
    FaCamera,
    FaRegCalendar,
    FaQuoteLeft,
    FaBookOpen,
    FaTrash,
} from "react-icons/fa6";
import Button from "@/components/UI/Button/Button";
import {
    UPDATE_AVATAR,
    UPDATE_BANNER,
    REMOVE_BANNER,
} from "@/graphql/user/profile";
import { WHOAMI } from "@/graphql/user/auth";
import {
    AVATAR_LIMITS,
    BANNER_LIMITS,
    MAX_IMAGE_BYTES,
    prepareImageForUpload,
} from "@/lib/image";
import { useToast } from "@/hooks/toast/useToast";
import { User } from "@/types/types";
import { Card } from "./ProfileUI";
import UploadVeil from "./hero/UploadVeil";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import TitlePlate from "./hero/TitlePlate";
import StateNote from "@/components/UI/StateNote";
import ReportButton from "@/components/sections/moderation/ReportButton";
import ModeratedNote from "@/components/sections/moderation/ModeratedNote";
import { isResetUserName } from "@/lib/report";

interface ProfileHeroProps {
    user: User;
    isOwner: boolean;
    onOpenEdit: () => void;
}

const memberSince = (iso?: string) => {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat("fr-FR", {
        month: "long",
        year: "numeric",
    }).format(date);
};

export default function ProfileHero({
    user,
    isOwner,
    onOpenEdit,
}: ProfileHeroProps) {
    const avatarInput = useRef<HTMLInputElement>(null);
    const bannerInput = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState<"avatar" | "banner" | null>(null);
    const [followModal, setFollowModal] = useState<
        "followers" | "following" | null
    >(null);
    const { showToast } = useToast();

    const refetch = [{ query: WHOAMI }];
    const [updateAvatar] = useMutation(UPDATE_AVATAR, {
        refetchQueries: refetch,
    });
    const [updateBanner] = useMutation(UPDATE_BANNER, {
        refetchQueries: refetch,
    });
    const [removeBanner] = useMutation(REMOVE_BANNER, {
        refetchQueries: refetch,
    });

    const handleUpload = async (
        kind: "avatar" | "banner",
        e: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (file.size > MAX_IMAGE_BYTES) {
            showToast({
                type: "error",
                title: "Image trop lourde",
                description: "Choisissez une image de moins de 8 Mo.",
            });
            return;
        }
        setBusy(kind);
        try {
            const data = await prepareImageForUpload(
                file,
                kind === "avatar" ? AVATAR_LIMITS : BANNER_LIMITS,
            );
            if (kind === "avatar") await updateAvatar({ variables: { data } });
            else await updateBanner({ variables: { data } });
        } catch {
            showToast({
                type: "error",
                title: "Échec de l'envoi",
                description: "L'image n'a pas pu être envoyée.",
            });
        } finally {
            setBusy(null);
        }
    };

    const title = user.title?.label ?? "";
    const since = memberSince(user.createdAt);

    return (
        <Card glow={false} className="grain fade-up @container overflow-hidden">
            {/* Bannière éditable en place */}
            <div className="group/banner relative h-32 sm:h-44 md:h-52">
                {user.banner ? (
                    <img
                        src={user.banner}
                        alt="Bannière"
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                ) : (
                    <>
                        <div className="absolute inset-0 bg-[radial-gradient(120%_140%_at_20%_-20%,hsl(43_38%_34%)_0%,hsl(28_24%_18%)_45%,hsl(20_3%_15%)_100%)]" />
                        <div className="grain absolute inset-0 opacity-50" />
                    </>
                )}
                <div className="via-primary/45 bg-linear-to-r absolute inset-x-0 bottom-0 z-10 h-px from-transparent to-transparent" />

                {isOwner && busy !== "banner" && (
                    <div className="touch:opacity-100 absolute right-3 top-3 z-10 flex items-center gap-2 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover/banner:opacity-100">
                        <button
                            type="button"
                            onClick={() => bannerInput.current?.click()}
                            className="border-primary/70 bg-background/55 text-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-ring inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border-2 px-3 py-1.5 text-sm font-bold backdrop-blur-sm transition-colors focus:outline-none focus-visible:ring-2"
                        >
                            <FaCamera aria-hidden="true" /> Changer la bannière
                        </button>
                        {user.banner && (
                            <button
                                type="button"
                                onClick={() => removeBanner()}
                                className="border-destructive/60 bg-background/55 text-error hover:bg-destructive focus-visible:ring-ring inline-flex items-center gap-2 whitespace-nowrap rounded-lg border-2 px-3 py-1.5 text-sm font-bold backdrop-blur-sm transition-colors hover:text-white focus:outline-none focus-visible:ring-2"
                            >
                                <FaTrash aria-hidden="true" /> Retirer
                                <span className="sr-only"> la bannière</span>
                            </button>
                        )}
                    </div>
                )}
                {busy === "banner" && <UploadVeil rounded="rounded-none" />}
            </div>

            <input
                ref={avatarInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload("avatar", e)}
            />
            <input
                ref={bannerInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload("banner", e)}
            />

            {/* Corps */}
            <div className="@4xl:px-8 relative px-5 pb-6">
                {/* Avatar chevauchant, éditable en place */}
                <div className="@4xl:-top-14 @4xl:left-8 @4xl:translate-x-0 absolute -top-12 left-1/2 z-20 -translate-x-1/2">
                    <div className="relative">
                        <ReaderAvatar
                            userName={user.userName}
                            avatar={user.avatar}
                            alt={user.userName}
                            tone="gold"
                            className="@4xl:h-28 @4xl:w-28 @4xl:text-4xl h-24 w-24 text-3xl shadow-[0_8px_30px_-6px_hsl(0_0%_0%/0.6)]"
                        >
                            {isOwner && busy !== "avatar" && (
                                <button
                                    type="button"
                                    aria-label="Changer la photo de profil"
                                    onClick={() => avatarInput.current?.click()}
                                    className="bg-background/65 text-primary focus-visible:ring-ring absolute inset-0 z-10 grid cursor-pointer place-items-center rounded-full opacity-0 transition-opacity duration-200 hover:opacity-100 focus:opacity-100 focus:outline-none focus-visible:ring-2"
                                >
                                    <FaCamera size={22} />
                                    <span className="text-xxs mt-1 font-bold uppercase tracking-wider">
                                        Changer
                                    </span>
                                </button>
                            )}
                            {busy === "avatar" && (
                                <UploadVeil rounded="rounded-full" />
                            )}
                        </ReaderAvatar>
                        {/* Pastille appareil photo, centrée sur le bord à 45° (½ + ½·cos 45°) */}
                        {isOwner && (
                            <span className="absolute left-[85.36%] top-[85.36%] z-30 -translate-x-1/2 -translate-y-1/2">
                                <Button
                                    variant="primary"
                                    size="icon"
                                    ariaLabel="Changer la photo de profil"
                                    onClick={() => avatarInput.current?.click()}
                                    disabled={busy === "avatar"}
                                    className="hover:bg-background size-8 rounded-full"
                                >
                                    <FaCamera />
                                </Button>
                            </span>
                        )}
                    </div>
                </div>

                <div className="@4xl:flex-row @4xl:items-end @4xl:justify-between @4xl:gap-6 @4xl:pl-40 @4xl:pt-4 @4xl:text-left flex flex-col items-center pt-16 text-center">
                    {/* Identité */}
                    <div className="@4xl:items-start flex min-w-0 flex-col items-center gap-3">
                        <h1 className="text-foreground font-quote @4xl:text-4xl text-2xl font-medium leading-tight">
                            {user.userName}
                        </h1>
                        {since && (
                            <div className="text-muted-foreground @4xl:justify-start flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm">
                                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                    <FaRegCalendar
                                        size={13}
                                        className="text-primary/60"
                                    />
                                    Membre depuis {since}
                                </span>
                            </div>
                        )}
                        <div className="mt-1">
                            <TitlePlate
                                level={user.level}
                                title={title}
                                iconKey={user.title?.iconKey ?? null}
                            />
                        </div>
                    </div>

                    {/* Action principale : ouvre la modale */}
                    {isOwner && (
                        <div className="@4xl:mt-0 @4xl:self-start @4xl:pt-1 mt-5 flex shrink-0 items-center gap-2">
                            <Button
                                variant="primary"
                                onClick={onOpenEdit}
                                leftIcon={<FaPen />}
                            >
                                Modifier le profil
                            </Button>
                        </div>
                    )}
                    {!isOwner && (
                        <div className="@4xl:mt-0 @4xl:self-start @4xl:pt-1 mt-5 flex shrink-0 items-center gap-2">
                            <FollowButton
                                targetId={user.id}
                                isFollowedByMe={user.isFollowedByMe ?? false}
                            />
                            {user.isLibraryPublic && (
                                <Button
                                    variant="outline"
                                    to={`/profil/${user.id}/bibliotheque`}
                                    leftIcon={<FaBookOpen />}
                                >
                                    Ses rayons
                                </Button>
                            )}
                            {!user.profileModerationReason && (
                                <ReportButton
                                    variant="framed"
                                    target={{
                                        targetType: "PROFILE",
                                        targetId: user.id,
                                        summary: `Le profil de ${user.userName} : bio, avatar et bannière`,
                                    }}
                                    ownerId={user.id}
                                />
                            )}
                        </div>
                    )}
                </div>

                {(user.profileModerationReason ||
                    (isOwner && isResetUserName(user))) && (
                    <div className="@4xl:pl-40 mt-5 flex max-w-2xl flex-col gap-2.5">
                        {user.profileModerationReason && (
                            <ModeratedNote
                                targetType="PROFILE"
                                targetId={user.id}
                                reason={user.profileModerationReason}
                                ownerId={user.id}
                            />
                        )}
                        {isOwner && isResetUserName(user) && (
                            <StateNote tone="info">
                                Votre pseudo a été remplacé par la modération.
                                Vous pouvez en choisir un nouveau dans «
                                Modifier le profil ».
                            </StateNote>
                        )}
                    </div>
                )}

                {/* Bio */}
                <div className="@4xl:pl-40 mt-5">
                    {user.bio ? (
                        <p className="text-foreground/85 font-quote max-w-2xl text-lg italic leading-relaxed">
                            <FaQuoteLeft
                                size={13}
                                className="text-primary/50 -mt-1 mr-1.5 inline-block"
                            />
                            {user.bio}
                        </p>
                    ) : (
                        <p className="text-muted-foreground/75 font-quote max-w-xl text-base italic">
                            {isOwner
                                ? "Vous n'avez pas encore écrit votre préface."
                                : "Ce lecteur n'a pas encore écrit sa préface."}
                        </p>
                    )}
                </div>

                {/* Compteurs abonnés / abonnements + bouton suivre */}
                <div className="@4xl:pl-40 mt-4 flex flex-wrap items-center gap-4">
                    <button
                        type="button"
                        onClick={() => setFollowModal("followers")}
                        className="text-foreground hover:text-primary cursor-pointer text-sm transition-colors"
                    >
                        <span className="font-title">
                            {user.followerCount ?? 0}
                        </span>{" "}
                        <span className="text-muted-foreground">abonnés</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setFollowModal("following")}
                        className="text-foreground hover:text-primary cursor-pointer text-sm transition-colors"
                    >
                        <span className="font-title">
                            {user.followingCount ?? 0}
                        </span>{" "}
                        <span className="text-muted-foreground">
                            abonnements
                        </span>
                    </button>
                </div>

                {followModal && (
                    <FollowListModal
                        userId={user.id}
                        userName={user.userName}
                        isOwner={isOwner}
                        mode={followModal}
                        onClose={() => setFollowModal(null)}
                    />
                )}
            </div>
        </Card>
    );
}
