import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import CardCarouselSkeleton from "@/components/UI/skeleton/CardCarouselSkeleton";
import SectionLead from "@/components/sections/book/detail/SectionLead";
import CardCarousel from "./CardCarousel";
import { DiscoverySectionProps } from "@/types/types";

/**
 * Section de découverte chargée à part de sa page (même rayon, auteurs
 * proches, aimés par vos abonnements) : squelette au premier chargement,
 * rien quand il n'y a rien à proposer, bannière de nouvel essai en cas d'échec.
 */
export default function DiscoverySection({
    kicker,
    title,
    loading,
    error,
    onRetry,
    isEmpty,
    subject,
    itemClassName,
    children,
}: DiscoverySectionProps) {
    if (loading && isEmpty)
        return (
            <CardCarouselSkeleton
                label={`Chargement de ${subject}`}
                itemClassName={itemClassName}
            />
        );
    if (error && isEmpty)
        return (
            <LoadErrorBanner
                retryAriaLabel={`Recharger ${subject}`}
                onRetry={onRetry}
            >
                Impossible de charger {subject} pour le moment.
            </LoadErrorBanner>
        );
    if (isEmpty) return null;

    return (
        <section>
            <SectionLead kicker={kicker} title={title} />
            <CardCarousel itemClassName={itemClassName}>
                {children}
            </CardCarousel>
        </section>
    );
}
