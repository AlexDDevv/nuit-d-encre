import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import BookCard from "@/components/sections/book/BookCard/BookCard";
import DiscoverySection from "@/components/sections/shared/DiscoverySection";
import { useLikedByFollowing } from "@/hooks/recommendation/useRecommendations";
import { likersLabel } from "@/lib/likers";
import { LikedByFollowingProps } from "@/types/types";

/**
 * Fil, onglet « Abonnements » : livres recommandés, mis en favori ou bien
 * notés par les lecteurs suivis, ceux qu'on n'a pas encore en tête.
 */
export default function LikedByFollowing({ enabled }: LikedByFollowingProps) {
    const { items, loading, error, refetch } = useLikedByFollowing(!enabled);
    if (!enabled) return null;

    return (
        <div className="mb-10">
            <DiscoverySection
                kicker="Vos abonnements"
                title="Aimés par vos abonnements"
                loading={loading}
                error={error}
                onRetry={() => void refetch()}
                isEmpty={items.length === 0}
                subject="les livres aimés par vos abonnements"
            >
                {items.map(({ book, likerCount, likers }) => (
                    <div key={book.id} className="flex flex-col gap-2">
                        <BookCard book={book} className="w-full" />
                        <TruncatedTooltip>
                            <p className="text-muted-foreground font-quote wrap-anywhere line-clamp-2 text-sm italic">
                                {likersLabel(
                                    likers.map((liker) => liker.userName),
                                    likerCount,
                                )}
                            </p>
                        </TruncatedTooltip>
                    </div>
                ))}
            </DiscoverySection>
        </div>
    );
}
