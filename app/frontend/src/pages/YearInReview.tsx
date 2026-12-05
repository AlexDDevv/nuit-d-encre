import { ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@apollo/client";
import Button from "@/components/UI/Button/Button";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import NocturneLoader from "@/components/UI/loader/NocturneLoader";
import YearInReviewPlayer from "@/components/sections/yearInReview/YearInReviewPlayer";
import YearInReviewShell from "@/components/sections/yearInReview/YearInReviewShell";
import { GET_USER_PROFILE } from "@/graphql/user/profile";
import { GET_YEAR_IN_REVIEW } from "@/graphql/user/yearInReview";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import {
    GRAPHQL_ERROR_CODES,
    hasGraphQLErrorCode,
    isNotFoundError,
} from "@/lib/graphqlErrors";
import { isReviewYearOpen } from "@/lib/yearInReview";
import { User, YearInReview as YearInReviewData } from "@/types/types";

/** Message plein écran (bilan fermé, privé ou introuvable). */
function Notice({
    title,
    children,
    onClose,
}: {
    title: string;
    children?: ReactNode;
    onClose: () => void;
}) {
    return (
        <YearInReviewShell label={title} onClose={onClose}>
            <div className="flex h-full flex-col justify-center gap-5 px-7 sm:px-10">
                <h1 className="font-quote text-foreground text-4xl leading-tight">
                    {title}
                </h1>
                {children}
                <Button
                    variant="outline"
                    size="lg"
                    onClick={onClose}
                    className="self-start"
                >
                    Retour au profil
                </Button>
            </div>
        </YearInReviewShell>
    );
}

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
    const isOwner = currentUser?.id === id;

    const profile = useQuery<{ getUserProfile: User | null }>(
        GET_USER_PROFILE,
        { variables: { id }, skip: !open },
    );
    const review = useQuery<{ yearInReview: YearInReviewData }>(
        GET_YEAR_IN_REVIEW,
        { variables: { userId: id, year }, skip: !open },
    );

    const close = () => navigate(isOwner ? "/profil" : `/profil/${id}`);
    const owner = profile.data?.getUserProfile;
    const data = review.data?.yearInReview;
    const error = review.error ?? profile.error;

    const content = (() => {
        if (!open) {
            return (
                <Notice
                    title={`Le bilan ${yearParam} n'est pas encore ouvert`}
                    onClose={close}
                >
                    <p className="text-muted-foreground text-lg">
                        Le bilan d'une année ouvre le 1er décembre.
                    </p>
                </Notice>
            );
        }
        if (data && owner) {
            return (
                <YearInReviewPlayer
                    review={data}
                    subject={{
                        id: owner.id,
                        userName: owner.userName,
                        avatar: owner.avatar,
                        isLibraryPublic: Boolean(owner.isLibraryPublic),
                        isOwner,
                    }}
                    onClose={close}
                />
            );
        }
        if (hasGraphQLErrorCode(error, GRAPHQL_ERROR_CODES.forbidden)) {
            return (
                <Notice title="Ce bilan est privé" onClose={close}>
                    <p className="text-muted-foreground text-lg">
                        {owner?.userName ?? "Ce lecteur"} ne partage pas sa
                        bibliothèque, ni donc son bilan de l'année.
                    </p>
                </Notice>
            );
        }
        if (isNotFoundError(error)) {
            return <Notice title="Bilan introuvable" onClose={close} />;
        }
        if (error) {
            return (
                <Notice title={`Bilan ${year}`} onClose={close}>
                    <LoadErrorBanner
                        onRetry={() => {
                            void profile.refetch();
                            void review.refetch();
                        }}
                        retryAriaLabel="Recharger le bilan"
                    >
                        Le bilan n'a pas pu être chargé.
                    </LoadErrorBanner>
                </Notice>
            );
        }
        return <NocturneLoader concept="livre" fullscreen label />;
    })();

    return (
        <>
            <Helmet>
                <title>
                    {owner
                        ? `L'année de lecture ${yearParam} de ${owner.userName} | Nuit d'Encre`
                        : `Bilan ${yearParam} | Nuit d'Encre`}
                </title>
            </Helmet>
            {content}
        </>
    );
}
