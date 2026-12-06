import MoonMedallion from "@/components/sections/shared/MoonMedallion";
import { SlideFrame } from "@/components/sections/yearInReview/SlideParts";
import { Skeleton } from "./Skeleton";

/** Chargement du bilan, dans son cadre : médaillon, message et diapositive esquissée. */
export default function YearInReviewSkeleton() {
    return (
        <SlideFrame className="gap-7">
            <MoonMedallion size={80} />
            <p
                className="font-quote text-muted-foreground text-lg italic"
                role="status"
            >
                Un instant, la chandelle s'allume…
            </p>
            <div className="mt-6 flex flex-col gap-3.5">
                <Skeleton className="h-4.5 bg-muted w-3/5" />
                <Skeleton className="bg-muted h-24 w-1/2" />
                <Skeleton className="h-5.5 bg-muted w-1/3" />
            </div>
        </SlideFrame>
    );
}
