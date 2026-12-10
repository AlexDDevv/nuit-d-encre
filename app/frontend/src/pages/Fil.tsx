import PageTitle from "@/components/UI/PageTitle";
import { useState } from "react";
import { useActivityFeed } from "@/hooks/follow/useActivityFeed";
import FeedTabs from "@/components/sections/feed/FeedTabs";
import FeedFilterBar from "@/components/sections/feed/FeedFilterBar";
import FeedList from "@/components/sections/feed/FeedList";
import LikedByFollowing from "@/components/sections/recommendation/LikedByFollowing";
import DiscoveryBanner from "@/components/sections/feed/DiscoveryBanner";
import { FeedTimelineSkeleton } from "@/components/UI/skeleton/FeedSkeleton";
import Ornament from "@/components/sections/shared/Ornament";
import Button from "@/components/UI/Button";
import { ActivityFilter, FeedTab } from "@/types/types";

/**
 * Page « Fil d'activité » : bascule abonnements / communauté, filtres par
 * catégorie et pagination. Sans abonnement, le fil s'ouvre d'office sur la
 * communauté (onglet verrouillé + encart de découverte).
 */
export default function Fil() {
    const [tab, setTab] = useState<FeedTab>("abonnements");
    const [filter, setFilter] = useState<ActivityFilter>("all");

    const { entries, discovery, isEmpty, loading, hasMore, loadMore } =
        useActivityFeed(tab, filter);

    const changeTab = (next: FeedTab) => {
        setTab(next);
        setFilter("all");
    };

    const subtitle = isEmpty
        ? "À défaut d'abonnements, le fil s'ouvre sur la communauté - un seuil vers d'autres veilleurs."
        : discovery
          ? "Les dernières traces d'encre de tous les lecteurs de Nuit d'Encre."
          : "Les dernières traces d'encre des lecteurs que vous suivez.";

    return (
        <section className="mx-auto w-full max-w-3xl px-4 py-7 md:px-6 md:py-9">
            <PageTitle>Fil d'activité</PageTitle>
            <div className="mb-7 flex justify-center">
                <FeedTabs
                    value={isEmpty ? "communaute" : tab}
                    onChange={changeTab}
                    locked={isEmpty}
                />
            </div>

            <div className="mb-7 text-center">
                <Ornament width="w-12" className="mb-3" />
                <h1 className="text-foreground font-quote text-3xl font-medium leading-none md:text-4xl">
                    Fil d'activité
                </h1>
                <p className="text-muted-foreground font-body mx-auto mt-3 max-w-md text-pretty text-sm leading-relaxed">
                    {subtitle}
                </p>
            </div>

            {isEmpty && <DiscoveryBanner />}

            <LikedByFollowing enabled={tab === "abonnements" && !isEmpty} />

            <div className="mb-8">
                <FeedFilterBar value={filter} onChange={setFilter} />
            </div>

            {loading && entries.length === 0 ? (
                <FeedTimelineSkeleton />
            ) : entries.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                    <Ornament width="w-10" />
                    <p className="text-muted-foreground/80 font-quote text-base italic">
                        Aucune trace de cette nature pour l'instant.
                    </p>
                    {filter !== "all" && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setFilter("all")}
                        >
                            Voir tout le fil
                        </Button>
                    )}
                </div>
            ) : (
                <FeedList
                    entries={entries}
                    discovery={discovery}
                    hasMore={hasMore}
                    onLoadMore={loadMore}
                />
            )}

            <footer className="mt-14 flex flex-col items-center gap-3 pb-6 text-center">
                <Ornament />
                <p className="text-muted-foreground/75 font-quote mx-auto max-w-md text-sm italic">
                    « Lire, c'est veiller à côté de quelqu'un. »
                </p>
            </footer>
        </section>
    );
}
