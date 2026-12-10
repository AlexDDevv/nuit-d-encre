import { cn } from "@/lib/utils";
import { CardCarouselSkeletonProps } from "@/types/types";
import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

/** Section à carrousel en chargement : titre et couvertures 2:3 en ligne. */
export default function CardCarouselSkeleton({
    label,
    count = 5,
    itemClassName,
}: CardCarouselSkeletonProps) {
    return (
        <SkeletonRegion label={label} className="flex flex-col gap-5">
            <Skeleton className="h-7 w-56 rounded-lg" />
            <div className="flex gap-5 overflow-hidden">
                {Array.from({ length: count }, (_, index) => (
                    <Skeleton
                        key={index}
                        className={cn(
                            "aspect-2/3 w-44 shrink-0 rounded-xl",
                            itemClassName,
                        )}
                    />
                ))}
            </div>
        </SkeletonRegion>
    );
}
