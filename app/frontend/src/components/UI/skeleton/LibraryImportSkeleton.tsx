import Card from "@/components/UI/Card";
import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

/** Page d'import en chargement : on ignore encore à quelle étape elle en est. */
export default function LibraryImportSkeleton() {
    return (
        <SkeletonRegion
            as="section"
            label="Chargement de votre import"
            className="max-w-330 mx-auto flex w-full flex-col gap-8"
        >
            <div className="flex flex-col gap-4">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-10 w-4/5 max-w-lg" />
                <Skeleton className="h-4 w-full max-w-2xl" />
                <Skeleton className="h-4 w-3/5 max-w-md" />
            </div>
            <Card className="max-w-190 flex flex-col gap-5 px-4 py-5 sm:p-6">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-3.5 rounded-full" />
                {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} className="h-4" />
                ))}
            </Card>
            <Skeleton className="h-11 rounded-lg sm:w-48" />
        </SkeletonRegion>
    );
}
