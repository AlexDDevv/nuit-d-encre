import { useQuery } from "@apollo/client";
import { FaUserGroup } from "react-icons/fa6";
import { GET_FOLLOWERS, GET_FOLLOWING } from "@/graphql/user/follow";
import UserLink from "@/components/sections/profile/UserLink";
import DialogFrame from "@/components/UI/DialogFrame";
import { useModalTransition } from "@/hooks/modal/useModalTransition";
import { Skeleton } from "@/components/UI/skeleton/Skeleton";
import SkeletonRegion from "@/components/UI/skeleton/SkeletonRegion";
import { FollowListModalProps, User } from "@/types/types";

/** Modale listant les abonnés ou abonnements d'un profil. */
export default function FollowListModal({
    userId,
    userName,
    isOwner,
    mode,
    onClose,
}: FollowListModalProps) {
    const { closing, requestClose } = useModalTransition({ onClose });
    const isFollowers = mode === "followers";
    const query = isFollowers ? GET_FOLLOWERS : GET_FOLLOWING;
    const { data, loading } = useQuery(query, { variables: { userId } });
    const users: User[] =
        (isFollowers ? data?.followers : data?.following) ?? [];

    const title = isFollowers ? "Abonnés" : "Abonnements";
    const subtitle = isFollowers
        ? isOwner
            ? "Les lecteurs qui suivent vos lectures."
            : `Les lecteurs qui suivent ${userName}.`
        : isOwner
          ? "Les lecteurs dont vous suivez les lectures."
          : `Les lecteurs que suit ${userName}.`;

    return (
        <DialogFrame
            closing={closing}
            onClose={requestClose}
            labelledBy="follow-title"
            className="max-w-md"
        >
            {/* en-tête */}
            <div className="shrink-0 px-5 pb-5 pt-7 text-center sm:px-8 sm:pt-8">
                <div className="mb-2.5 flex items-center justify-center gap-2.5">
                    <span className="bg-primary/45 h-px w-7" />
                    <FaUserGroup
                        size={13}
                        className="text-primary/70"
                        aria-hidden="true"
                    />
                    <span className="bg-primary/45 h-px w-7" />
                </div>
                <h2
                    id="follow-title"
                    className="text-foreground font-quote text-3xl leading-tight tracking-tight"
                >
                    {title}
                    {!loading && (
                        <span className="text-primary/70 ml-2 font-mono text-base">
                            {users.length}
                        </span>
                    )}
                </h2>
                <p className="font-quote text-muted-foreground mx-auto mt-2 max-w-sm text-base italic leading-relaxed">
                    {subtitle}
                </p>
            </div>

            {/* liste défilable */}
            <div className="border-hairline min-h-0 flex-1 overflow-y-auto border-t border-dashed px-5 pb-7 pt-5 sm:px-8 sm:pb-8">
                {loading ? (
                    <SkeletonRegion
                        label="Chargement des lecteurs"
                        className="flex flex-col gap-2"
                    >
                        {[0, 1, 2].map((i) => (
                            <Skeleton key={i} className="h-16 rounded-xl" />
                        ))}
                    </SkeletonRegion>
                ) : users.length === 0 ? (
                    <p className="text-muted-foreground font-quote text-center text-base italic">
                        {isFollowers
                            ? "Aucun abonné pour l'instant."
                            : "Aucun abonnement pour l'instant."}
                    </p>
                ) : (
                    // Délégation : un lien de la liste ferme la modale. Entrée sur un
                    // lien déclenche aussi un clic, le clavier est donc couvert.
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
                    <ul className="flex flex-col gap-2" onClick={requestClose}>
                        {users.map((u) => (
                            <li key={u.id}>
                                <UserLink
                                    id={u.id}
                                    userName={u.userName}
                                    avatar={u.avatar}
                                    className="border-border hover:border-primary/55 bg-sunken/60 flex w-full rounded-xl border px-3 py-2.5 transition-colors duration-200"
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </DialogFrame>
    );
}
