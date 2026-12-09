import NotificationsHeader from "@/components/sections/notification/NotificationsHeader";
import { cn } from "@/lib/utils";
import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

/** Lignes de notifications en chargement (panneau et page). */
export function NotificationRowsSkeleton({ rows = 4 }: { rows?: number }) {
    const widths = ["w-[70%]", "w-[55%]", "w-[80%]", "w-[60%]"];
    return (
        <SkeletonRegion label="Chargement des notifications">
            <ul className="flex flex-col gap-2.5">
                {Array.from({ length: rows }, (_, i) => (
                    <li
                        key={i}
                        className="border-border bg-card flex items-start gap-3 rounded-xl border-2 px-3.5 py-3.5"
                    >
                        <Skeleton className="size-10 shrink-0 rounded-full" />
                        <div className="flex flex-1 flex-col gap-2 pt-1">
                            <Skeleton
                                className={cn(
                                    "h-3.5",
                                    widths[i % widths.length],
                                )}
                            />
                            <Skeleton className="h-3 w-[40%]" />
                            <Skeleton className="h-2.5 w-24" />
                        </div>
                    </li>
                ))}
            </ul>
        </SkeletonRegion>
    );
}

/** Squelette de la page Notifications (fallback de route). */
export default function NotificationsSkeleton() {
    return (
        <section className="max-w-180 mx-auto flex w-full flex-col gap-8 px-3.5 pb-14 pt-5 sm:px-6 sm:pt-12">
            <NotificationsHeader />
            <NotificationRowsSkeleton />
        </section>
    );
}
