import { Card } from "@/components/sections/profile/ProfileUI";
import { Skeleton } from "./Skeleton";
import SkeletonRegion from "./SkeletonRegion";

const LINE_WIDTHS = ["w-11/12", "w-4/5", "w-3/5"];

/** Carte de section en chargement (citations, listes du profil) : trois lignes. */
export default function SectionSkeleton({ label }: { label: string }) {
    return (
        <Card glow={false} className="p-5 md:p-6">
            <SkeletonRegion label={label} className="flex flex-col gap-3 py-2">
                {LINE_WIDTHS.map((width) => (
                    <Skeleton key={width} className={`h-3.5 ${width}`} />
                ))}
            </SkeletonRegion>
        </Card>
    );
}
