import { CATALOG_GRID } from "@/components/sections/shared/catalog";
import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

/** Grille du catalogue en chargement : couvertures 2:3 dans la grille réelle. */
export default function BookCardSkeleton() {
    return (
        <SkeletonRegion label="Chargement des livres" className={CATALOG_GRID}>
            {Array.from({ length: 12 }, (_, index) => (
                <Skeleton key={index} className="aspect-2/3 w-56 rounded-xl" />
            ))}
        </SkeletonRegion>
    );
}
