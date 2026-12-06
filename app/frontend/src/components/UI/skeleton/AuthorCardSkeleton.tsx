import { CATALOG_GRID } from "@/components/sections/shared/catalog";
import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

/**
 * Grille des auteurs en chargement, calquée sur la carte immersive : cadre
 * portrait 2:3, médaillon centré, nom et métadonnées en bas.
 */
export default function AuthorCardSkeleton() {
    return (
        <SkeletonRegion label="Chargement des auteurs" className={CATALOG_GRID}>
            {Array.from({ length: 12 }, (_, index) => (
                <div
                    key={index}
                    className="border-border bg-card aspect-2/3 relative overflow-hidden rounded-xl border-2"
                >
                    <div className="absolute inset-x-0 top-[14%] flex justify-center">
                        <Skeleton className="aspect-square w-[58%] rounded-full" />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-3.5">
                        <Skeleton className="h-4 w-4/5 rounded" />
                        <Skeleton className="h-3 w-1/2 rounded" />
                    </div>
                </div>
            ))}
        </SkeletonRegion>
    );
}
