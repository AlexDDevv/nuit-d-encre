import Banner from "@/components/UI/Banner/Banner";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import { GRAPHQL_ERROR_CODES, hasGraphQLErrorCode } from "@/lib/graphqlErrors";
import { LaunchErrorBannerProps } from "@/types/types";

/** L'import n'est pas parti : un autre tourne déjà, ou l'envoi a échoué. */
export default function LaunchErrorBanner({
    error,
    onRetry,
    onFollow,
}: LaunchErrorBannerProps) {
    if (hasGraphQLErrorCode(error, GRAPHQL_ERROR_CODES.conflict)) {
        return (
            <Banner
                variant="info"
                title="Un import est déjà en cours"
                action={{
                    label: "Suivre l'import",
                    ariaLabel: "Suivre l'import",
                    onClick: onFollow,
                }}
            >
                Vous l'avez lancé depuis un autre onglet ou un autre appareil.
                Celui-ci pourra partir une fois l'autre terminé.
            </Banner>
        );
    }
    return (
        <LoadErrorBanner onRetry={onRetry} retryAriaLabel="Relancer l'import">
            L'import n'est pas parti et vos rayons n'ont pas changé. Votre
            fichier est toujours prêt.
        </LoadErrorBanner>
    );
}
