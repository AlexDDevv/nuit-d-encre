import ProgressGauge from "@/components/UI/ProgressGauge";
import { readingProgress } from "@/lib/readingSession";
import { ReadingProgressLineProps } from "@/types/types";

/**
 * Avancement compact d'une lecture en cours (cartes de bibliothèque) : page
 * atteinte sur le total, pourcentage et jauge mince. Sans nombre de pages, la
 * page seule ; sans séance, « Pas encore commencé ».
 */
export default function ReadingProgressLine({
    page,
    pageCount,
}: ReadingProgressLineProps) {
    const progress = readingProgress(page, pageCount);

    if (!progress) {
        return (
            <p className="font-quote text-muted-foreground text-sm italic">
                Pas encore commencé
            </p>
        );
    }

    const pages = (
        <span className="text-foreground whitespace-nowrap font-mono text-xs font-medium">
            p. {progress.page}
            {progress.total > 0 && (
                <span className="text-muted-foreground font-normal">
                    {" "}
                    / {progress.total}
                </span>
            )}
        </span>
    );

    if (progress.percent === null) return pages;

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
                {pages}
                <span className="text-xxs tracking-label text-muted-foreground font-mono">
                    {progress.percent} %
                </span>
            </div>
            <ProgressGauge
                compact
                ratio={progress.percent / 100}
                label="Progression de la lecture"
                valueNow={progress.page}
                valueMax={progress.total}
                valueText={`${progress.percent} % lu`}
            />
        </div>
    );
}
