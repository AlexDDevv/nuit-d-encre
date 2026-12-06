import SkeletonRegion from "./SkeletonRegion";
import { Skeleton } from "./Skeleton";

/** Journal de lecture en chargement : trois séances sur leur fil de losanges. */
export default function ReadingJournalSkeleton() {
    return (
        <SkeletonRegion
            label="Chargement du carnet"
            className="border-border bg-card/60 rounded-xl border-2 px-4 py-1"
        >
            {Array.from({ length: 3 }, (_, i) => (
                <div
                    key={i}
                    className="border-hairline grid grid-cols-[22px_1fr] gap-3 border-b border-dashed py-3.5 last:border-b-0"
                >
                    <Skeleton className="mx-auto mt-1.5 size-2 rotate-45 rounded-[1px]" />
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-3.5 w-[55%]" />
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-4/5" />
                    </div>
                </div>
            ))}
        </SkeletonRegion>
    );
}
