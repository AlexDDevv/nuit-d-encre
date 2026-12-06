import { Card } from "@/components/sections/profile/ProfileUI";
import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

/**
 * Profil en chargement, sur la mise en page de `UserProfile` : bannière et
 * avatar chevauchant, progression, défi, statistiques, favoris et activité.
 */
export default function ProfileSkeleton() {
    return (
        <SkeletonRegion
            as="section"
            label="Chargement du profil"
            className="mx-auto flex w-full max-w-5xl flex-col gap-6 md:gap-7"
        >
            <Card glow={false} className="@container overflow-hidden">
                <Skeleton className="h-32 rounded-none sm:h-44 md:h-52" />
                <div className="@4xl:px-8 @4xl:items-start relative flex flex-col items-center gap-3 px-5 pb-6 pt-16">
                    <Skeleton className="@4xl:-top-14 @4xl:left-8 @4xl:translate-x-0 @4xl:size-28 border-card absolute -top-12 left-1/2 size-24 -translate-x-1/2 rounded-full border-4" />
                    <Skeleton className="h-8 w-56" />
                    <Skeleton className="h-3.5 w-40" />
                </div>
            </Card>
            <Skeleton className="h-40 rounded-xl" />
            <Skeleton className="h-56 rounded-xl" />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => (
                    <Skeleton key={i} className="h-16 rounded-xl" />
                ))}
            </div>
            <div className="grid grid-cols-1 gap-6 md:gap-7 lg:grid-cols-[1.05fr_1fr]">
                <Skeleton className="h-64 rounded-xl" />
                <Skeleton className="h-64 rounded-xl" />
            </div>
        </SkeletonRegion>
    );
}
