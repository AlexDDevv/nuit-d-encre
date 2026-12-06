import { cn } from "@/lib/utils";
import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

/** Podium et lignes du classement en chargement. */
export function LeaderboardListSkeleton() {
    const podium = [
        { avatar: "h-10 w-10 sm:h-20 sm:w-20", socle: "h-15 sm:h-23" },
        { avatar: "h-12 w-12 sm:h-26 sm:w-26", socle: "h-22 sm:h-33" },
        { avatar: "h-10 w-10 sm:h-20 sm:w-20", socle: "h-10 sm:h-16" },
    ];
    return (
        <SkeletonRegion label="Chargement du classement">
            <div className="flex items-end justify-center gap-1.5 pt-12 sm:gap-4">
                {podium.map((step, i) => (
                    <div
                        key={i}
                        className="max-w-55 flex flex-1 basis-0 flex-col items-center"
                    >
                        <div className="border-border bg-card py-4.5 flex w-full flex-col items-center gap-2.5 rounded-xl border-2 px-3">
                            <Skeleton
                                className={cn("rounded-full", step.avatar)}
                            />
                            <Skeleton
                                className={cn("h-3.5 w-[70%] rounded-md")}
                            />
                            <Skeleton
                                className={cn("h-3 w-[45%] rounded-md")}
                            />
                            <Skeleton
                                className={cn("h-5 w-[55%] rounded-md")}
                            />
                        </div>
                        <Skeleton
                            className={cn(
                                "mt-2.5 w-[86%] rounded-t-lg",
                                step.socle,
                            )}
                        />
                    </div>
                ))}
            </div>
            <Skeleton className="h-1 rounded-sm" />
            <div className="mt-8 flex flex-col gap-2">
                {[1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4].map((opacity) => (
                    <div
                        key={opacity}
                        style={{ opacity }}
                        className="border-border bg-card px-4.5 flex items-center gap-3.5 rounded-xl border-2 py-3"
                    >
                        <Skeleton
                            className={cn("h-4.5 w-7.5 ml-3.5 rounded-md")}
                        />
                        <Skeleton
                            className={cn(
                                "h-10.5 w-10.5 shrink-0 rounded-full",
                            )}
                        />
                        <div className="flex flex-1 flex-col gap-2">
                            <Skeleton
                                className={cn("h-3 w-[40%] rounded-md")}
                            />
                            <Skeleton
                                className={cn("h-2.5 w-[26%] rounded-md")}
                            />
                        </div>
                        <Skeleton className={cn("h-4.5 w-16 rounded-md")} />
                    </div>
                ))}
            </div>
        </SkeletonRegion>
    );
}

/** Squelette plein écran de la page Classement (fallback de route). */
export default function LeaderboardSkeleton() {
    return (
        <section className="max-w-204 mx-auto w-full px-3.5 py-5 sm:px-6 sm:py-12">
            <LeaderboardListSkeleton />
        </section>
    );
}
