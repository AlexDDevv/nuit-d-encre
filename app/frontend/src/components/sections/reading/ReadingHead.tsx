import { LuBookmark } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import ProgressGauge from "@/components/UI/ProgressGauge";
import StatusPill from "@/components/sections/library/UI/StatusPill";
import { readingProgress } from "@/lib/readingSession";
import { formatReadingDate } from "@/lib/readingDate";
import ReadingNumberMark from "./ReadingNumberMark";
import { ReadingDateCellProps, ReadingHeadProps } from "@/types/types";

function DateCell({ label, value }: ReadingDateCellProps) {
    return (
        <div>
            <div className="text-xxs tracking-label text-subtle-foreground font-mono uppercase">
                {label}
            </div>
            {value ? (
                <div className="text-primary/90 mt-1 font-mono text-sm">
                    {formatReadingDate(value)}
                </div>
            ) : (
                <div className="font-quote text-muted-foreground mt-1 text-sm italic">
                    Pas encore
                </div>
            )}
        </div>
    );
}

/**
 * En-tête de « Ma lecture » : statut, rang de lecture, page atteinte sur une
 * jauge pleine, dates de début et de fin, et l'appel « Noter ma page ».
 */
export default function ReadingHead({
    status,
    readingNumber,
    page,
    pageCount,
    startedAt,
    finishedAt,
    onAddSession,
}: ReadingHeadProps) {
    const progress = readingProgress(page, pageCount);

    return (
        <div className="border-border bg-card inset-shadow-highlight flex flex-col gap-4 rounded-xl border-2 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <StatusPill status={status} />
                <ReadingNumberMark readingNumber={readingNumber} />
            </div>

            {!progress ? (
                <p className="font-quote text-muted-foreground italic">
                    Pas encore commencé
                </p>
            ) : (
                <div className="flex flex-col gap-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="text-foreground font-mono text-xl font-medium leading-none">
                            p. {progress.page}
                            {progress.total > 0 && (
                                <span className="text-muted-foreground text-base font-normal">
                                    {" "}
                                    / {progress.total}
                                </span>
                            )}
                        </span>
                        {progress.percent !== null && (
                            <span className="text-xxs tracking-label text-muted-foreground font-mono">
                                {progress.percent} % lu
                            </span>
                        )}
                    </div>
                    {progress.percent !== null && (
                        <ProgressGauge
                            ratio={progress.percent / 100}
                            label="Progression de la lecture"
                            valueNow={progress.page}
                            valueMax={progress.total}
                            valueText={`${progress.percent} % lu`}
                        />
                    )}
                </div>
            )}

            <div className="border-hairline grid grid-cols-2 gap-3 border-t border-dashed pt-3.5">
                <DateCell label="Commencée le" value={startedAt} />
                <DateCell label="Terminée le" value={finishedAt} />
            </div>

            {onAddSession && (
                <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    className="h-12 gap-2.5 md:h-11"
                    leftIcon={<LuBookmark aria-hidden="true" />}
                    onClick={onAddSession}
                >
                    Noter ma page
                </Button>
            )}
        </div>
    );
}
