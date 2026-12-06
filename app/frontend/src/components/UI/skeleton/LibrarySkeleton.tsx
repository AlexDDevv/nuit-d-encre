import {
    COVER_GRID,
    LIST_STACK,
    SHELF_GRID,
} from "@/components/sections/shared/catalog";
import { LayoutOptionsValue } from "@/types/types";
import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

/** Rayons en chargement, dans la disposition choisie (grille, liste, étagère). */
export function LibraryBooksSkeleton({
    layout = "grid",
}: {
    layout?: LayoutOptionsValue;
}) {
    if (layout === "list") {
        return (
            <SkeletonRegion
                label="Chargement de vos rayons"
                className={LIST_STACK}
            >
                {Array.from({ length: 6 }, (_, i) => (
                    <Skeleton key={i} className="h-24 rounded-xl" />
                ))}
            </SkeletonRegion>
        );
    }
    return (
        <SkeletonRegion
            label="Chargement de vos rayons"
            className={layout === "shelf" ? SHELF_GRID : COVER_GRID}
        >
            {Array.from({ length: 10 }, (_, i) => (
                <Skeleton key={i} className="aspect-2/3 rounded-xl" />
            ))}
        </SkeletonRegion>
    );
}

/** Page Bibliothèque en chargement (code de la page) : en-tête et rayons. */
export default function LibrarySkeleton() {
    return (
        <section className="max-w-330 mx-auto flex w-full flex-col gap-8">
            <div className="flex flex-col gap-4" aria-hidden="true">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-12 w-64" />
                <Skeleton className="h-4 w-full max-w-2xl" />
            </div>
            <LibraryBooksSkeleton />
        </section>
    );
}
