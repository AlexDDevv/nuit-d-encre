import { countOf } from "@/lib/format";
import { useMemo, useState } from "react";
import { LuChevronDown, LuChevronUp } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import {
    groupSessionsByReading,
    readingLabel,
    sessionDeltas,
} from "@/lib/readingSession";
import { formatReadingDate } from "@/lib/readingDate";
import { cn } from "@/lib/utils";
import ReadingSessionItem from "./ReadingSessionItem";
import { ReadingJournalProps } from "@/types/types";

/** Séances montrées d'une ancienne lecture avant « Voir les … précédentes ». */
const PREVIEW_COUNT = 3;

/**
 * Journal de lecture : une section repliable par lecture (la plus récente
 * ouverte), chaque séance sur un fil de losanges.
 */
export default function ReadingJournal({
    sessions,
    currentReading,
    finishedAt,
    onEdit,
    onDelete,
}: ReadingJournalProps) {
    const readings = useMemo(
        () => groupSessionsByReading(sessions),
        [sessions],
    );
    const deltas = useMemo(() => sessionDeltas(sessions), [sessions]);
    const latestId = sessions[0]?.id;
    const [open, setOpen] = useState<Set<number>>(
        () => new Set(readings.slice(0, 1).map((r) => r.readingNumber)),
    );
    const [expanded, setExpanded] = useState<Set<number>>(() => new Set());

    const toggle = (set: Set<number>, n: number) => {
        const next = new Set(set);
        if (next.has(n)) next.delete(n);
        else next.add(n);
        return next;
    };

    return (
        <div className="flex flex-col gap-3">
            {readings.map(({ readingNumber, sessions: list }) => {
                const isCurrent = readingNumber === currentReading;
                const isOpen = open.has(readingNumber);
                const first = list[list.length - 1];
                const last = list[0];
                const count = countOf(list.length, "séance", "séances");
                const ended = !isCurrent || finishedAt;
                const meta = ended
                    ? `${count} · terminée le ${formatReadingDate(isCurrent && finishedAt ? finishedAt : last.readOn)}`
                    : `${count} · depuis le ${formatReadingDate(first.readOn)}`;
                const shown =
                    isCurrent || expanded.has(readingNumber)
                        ? list
                        : list.slice(0, PREVIEW_COUNT);
                const hidden = list.length - shown.length;
                const panelId = `reading-${readingNumber}`;

                return (
                    <section
                        key={readingNumber}
                        className={cn(
                            "bg-card/60 rounded-xl border-2",
                            isOpen ? "border-primary/30" : "border-border",
                        )}
                    >
                        <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() =>
                                setOpen((set) => toggle(set, readingNumber))
                            }
                            className="focus-visible:ring-ring flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2"
                        >
                            <span className="flex flex-col gap-0.5">
                                <span className="flex items-baseline gap-2.5">
                                    <span className="font-quote text-foreground text-lg italic">
                                        {readingLabel(readingNumber)}
                                    </span>
                                    {isCurrent && !finishedAt && (
                                        <span className="text-xxs tracking-caps text-primary/70 font-mono uppercase">
                                            En cours
                                        </span>
                                    )}
                                </span>
                                <span className="text-subtle-foreground font-mono text-xs">
                                    {meta}
                                </span>
                            </span>
                            {isOpen ? (
                                <LuChevronUp
                                    size={18}
                                    aria-hidden="true"
                                    className="text-primary ml-auto shrink-0"
                                />
                            ) : (
                                <LuChevronDown
                                    size={18}
                                    aria-hidden="true"
                                    className="text-primary ml-auto shrink-0"
                                />
                            )}
                        </button>
                        {isOpen && (
                            <div id={panelId}>
                                <ol className="border-border border-t px-4 pb-2 pt-1">
                                    {shown.map((session) => (
                                        <ReadingSessionItem
                                            key={session.id}
                                            session={session}
                                            delta={deltas.get(session.id) ?? 0}
                                            isLatest={session.id === latestId}
                                            onEdit={onEdit}
                                            onDelete={onDelete}
                                        />
                                    ))}
                                </ol>
                                {hidden > 0 && (
                                    <div className="px-4 pb-3.5">
                                        <Button
                                            variant="text"
                                            size="sm"
                                            className="h-11"
                                            rightIcon={
                                                <LuChevronDown aria-hidden="true" />
                                            }
                                            onClick={() =>
                                                setExpanded((set) =>
                                                    toggle(set, readingNumber),
                                                )
                                            }
                                        >
                                            {`Voir les ${countOf(hidden, "séance précédente", "séances précédentes")}`}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>
                );
            })}
        </div>
    );
}
