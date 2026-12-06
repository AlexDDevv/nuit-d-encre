import SkeletonRegion from "./SkeletonRegion";
import { Skeleton } from "./Skeleton";

/** Page d'une liste en chargement : en-tête puis trois livres. */
export default function BookListSkeleton() {
    return (
        <SkeletonRegion
            label="Chargement de la liste"
            className="mx-auto flex w-full max-w-5xl flex-col gap-5"
        >
            <div className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-full" />
                <Skeleton className="h-3.5 w-32" />
            </div>
            <Skeleton className="h-9 w-4/5" />
            <Skeleton className="h-3.5 w-full max-w-2xl" />
            <Skeleton className="h-3.5 w-2/3 max-w-xl" />
            <div className="mt-4 flex flex-col gap-4">
                {Array.from({ length: 3 }, (_, i) => (
                    <div
                        key={i}
                        className="border-border bg-card/60 flex gap-4 rounded-xl border-2 p-4"
                    >
                        <Skeleton className="h-6 w-6" />
                        <Skeleton className="aspect-2/3 md:w-21 w-16 rounded-sm" />
                        <div className="flex flex-1 flex-col gap-2">
                            <Skeleton className="h-4 w-4/5" />
                            <Skeleton className="h-3 w-1/2" />
                            <Skeleton className="mt-2.5 h-3 w-11/12" />
                            <Skeleton className="h-3 w-2/3" />
                        </div>
                    </div>
                ))}
            </div>
        </SkeletonRegion>
    );
}
