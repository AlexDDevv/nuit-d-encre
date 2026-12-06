import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

/** Squelette d'une entrée du fil (médaillon + lignes + chip de cible). */
function SkeletonEntry() {
    return (
        <li className="relative flex items-start gap-4">
            <Skeleton className="border-border relative z-10 h-11 w-11 shrink-0 rounded-full border-2" />
            <div className="flex-1 space-y-2.5 pt-1">
                <Skeleton className="h-3.5 w-40 rounded" />
                <div className="flex items-center gap-2">
                    <Skeleton className="h-7 w-7" />
                    <Skeleton className="h-3 w-2/3 rounded opacity-80" />
                </div>
                <Skeleton className="h-11 w-44 rounded-lg opacity-60" />
            </div>
        </li>
    );
}

/** Frise de chargement du fil : filet vertical + entrées esquissées. */
export function FeedTimelineSkeleton() {
    return (
        <SkeletonRegion label="Chargement du fil">
            <ul className="relative flex flex-col gap-7">
                <span
                    aria-hidden="true"
                    className="bg-border absolute bottom-3 left-[21px] top-3 w-px"
                />
                {Array.from({ length: 5 }).map((_, i) => (
                    <SkeletonEntry key={i} />
                ))}
            </ul>
        </SkeletonRegion>
    );
}

/** Squelette plein écran de la page Fil (fallback de route et de chargement). */
export default function FeedSkeleton() {
    return (
        <section className="mx-auto w-full max-w-3xl px-4 py-7 md:px-6 md:py-9">
            <FeedTimelineSkeleton />
        </section>
    );
}
