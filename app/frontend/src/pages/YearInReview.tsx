import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@apollo/client";
import {
    LuCalendarClock,
    LuFlameKindling,
    LuLock,
    LuSearchX,
} from "react-icons/lu";
import ReviewNotice, {
    ReviewNoticeProps,
} from "@/components/sections/yearInReview/ReviewNotice";
import YearInReviewPlayer from "@/components/sections/yearInReview/YearInReviewPlayer";
import YearInReviewShell from "@/components/sections/yearInReview/YearInReviewShell";
import Button from "@/components/UI/Button/Button";
import PageTitle from "@/components/UI/PageTitle";
import YearInReviewSkeleton from "@/components/UI/skeleton/YearInReviewSkeleton";
import { GET_USER_PROFILE } from "@/graphql/user/profile";
import { GET_YEAR_IN_REVIEW } from "@/graphql/user/yearInReview";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import {
    GRAPHQL_ERROR_CODES,
    hasGraphQLErrorCode,
    isNotFoundError,
} from "@/lib/graphqlErrors";
import {
    isReviewYearOpen,
    latestReviewYear,
    ofReader,
    reviewLinkLabel,
    yearInReviewPath,
} from "@/lib/yearInReview";
import { User, YearInReview as YearInReviewData } from "@/types/types";

const ICON_SIZE = 30;

/**
 * Bilan de l'année d'un lecteur, `/profil/:id/bilan/:year`. Sans garde : c'est
 * le lien partagé ; l'API ne le sert qu'à qui peut voir la bibliothèque.
 */
export default function YearInReview() {
    const { id = "", year: yearParam = "" } = useParams();
    const navigate = useNavigate();
    const { user: currentUser } = useAuthContext();
    const year = Number(yearParam);
    const open = isReviewYearOpen(year);
    const latest = latestReviewYear();
    const isOwner = currentUser?.id === id;

    const profile = useQuery<{ getUserProfile: User | null }>(
        GET_USER_PROFILE,
        { variables: { id }, skip: !open },
    );
    const review = useQuery<{ yearInReview: YearInReviewData }>(
        GET_YEAR_IN_REVIEW,
        { variables: { userId: id, year }, skip: !open },
    );

    const profilePath = isOwner ? "/profil" : `/profil/${id}`;
    const close = () => navigate(profilePath);
    const owner = profile.data?.getUserProfile;
    const data = review.data?.yearInReview;
    const error = review.error ?? profile.error;
    const eyebrow = `Bilan ${yearParam}`;

    const backToProfile = (
        <Button variant="outline" size="lg" to={profilePath} fullWidth>
            {owner && !isOwner
                ? `Voir le profil ${ofReader(owner.userName)}`
                : "Retour au profil"}
        </Button>
    );

    const notice = (props: ReviewNoticeProps) => (
        <YearInReviewShell
            label={props.title}
            eyebrow={eyebrow}
            onClose={close}
        >
            <ReviewNotice {...props} />
        </YearInReviewShell>
    );

    const content = (() => {
        if (!open && Number.isInteger(year) && year > latest) {
            return notice({
                medal: <LuCalendarClock size={ICON_SIZE} />,
                tone: "info",
                title: "Ce bilan n'est pas encore écrit",
                lead: `L'année ${year} se lit encore au jour le jour. Son bilan ouvrira le 1er décembre ${year}.`,
                actions: (
                    <>
                        <Button
                            variant="primary"
                            size="lg"
                            to={yearInReviewPath(id, latest)}
                            fullWidth
                        >
                            {reviewLinkLabel(
                                {
                                    isOwner,
                                    userName: owner?.userName ?? "ce lecteur",
                                },
                                latest,
                            )}
                        </Button>
                        {backToProfile}
                    </>
                ),
            });
        }
        if (data && owner) {
            return (
                <YearInReviewPlayer
                    review={data}
                    subject={{
                        id: owner.id,
                        userName: owner.userName,
                        isLibraryPublic: Boolean(owner.isLibraryPublic),
                        isOwner,
                    }}
                    onClose={close}
                />
            );
        }
        if (hasGraphQLErrorCode(error, GRAPHQL_ERROR_CODES.forbidden)) {
            return notice({
                medal: <LuLock size={ICON_SIZE} />,
                tone: "reward",
                title: "Ce grimoire reste sous clé",
                lead: `${owner?.userName ?? "Ce lecteur"} garde ses rayons privés : son bilan ${year} ne s'ouvre que de son côté.`,
                actions: (
                    <>
                        {!currentUser && (
                            <Button
                                variant="primary"
                                size="lg"
                                to="/"
                                fullWidth
                            >
                                Découvrir Nuit d'Encre
                            </Button>
                        )}
                        {backToProfile}
                    </>
                ),
            });
        }
        if (!open || isNotFoundError(error)) {
            return notice({
                medal: <LuSearchX size={ICON_SIZE} />,
                tone: "info",
                title: "Bilan introuvable",
                lead: "Ce lien ne mène à aucun bilan de lecture.",
                actions: backToProfile,
            });
        }
        if (error) {
            return notice({
                medal: <LuFlameKindling size={ICON_SIZE} />,
                tone: "error",
                title: "La chandelle de l'atelier s'est éteinte",
                lead: isOwner
                    ? "Votre bilan n'a pas pu être rassemblé. Vos lectures, elles, sont bien rangées."
                    : "Ce bilan n'a pas pu être rassemblé.",
                actions: (
                    <>
                        <Button
                            variant="primary"
                            size="lg"
                            onClick={() => {
                                void profile.refetch();
                                void review.refetch();
                            }}
                            fullWidth
                        >
                            Réessayer
                        </Button>
                        <Button
                            variant="outline"
                            size="lg"
                            onClick={close}
                            fullWidth
                        >
                            Fermer
                        </Button>
                    </>
                ),
            });
        }
        return (
            <YearInReviewShell
                label="Chargement du bilan"
                eyebrow={eyebrow}
                onClose={close}
                busy
            >
                <YearInReviewSkeleton />
            </YearInReviewShell>
        );
    })();

    return (
        <>
            <PageTitle>
                {owner
                    ? `L'année de lecture ${yearParam} ${ofReader(owner.userName)}`
                    : `Bilan ${yearParam}`}
            </PageTitle>
            {content}
        </>
    );
}
