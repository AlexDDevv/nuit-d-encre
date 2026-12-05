import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { LuCalendarCheck } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { formatReadingDate, todayInputValue } from "@/lib/readingDate";
import { FinishedAtFieldProps } from "@/types/types";

/**
 * « Lu le » d'un livre lu : date de fin de lecture, qui fait compter le livre
 * pour le défi de son année. Sans date (livre ajouté directement comme lu),
 * le champ invite à la renseigner.
 */
export default function FinishedAtField({
    userBookId,
    finishedAt,
    onChange,
    disabled,
    readOnly = false,
    className,
}: FinishedAtFieldProps) {
    if (readOnly) {
        if (!finishedAt) return null;
        return (
            <p
                className={cn(
                    "text-muted-foreground font-body inline-flex items-center gap-1.5 text-xs",
                    className,
                )}
            >
                <LuCalendarCheck size={12} aria-hidden="true" />
                Lu le {formatReadingDate(finishedAt)}
            </p>
        );
    }

    const inputId = `finished-at-${userBookId}`;
    const hintId = `${inputId}-hint`;
    const hint = "Datez la lecture pour qu'elle compte dans votre défi";

    return (
        <div
            className={cn(
                // Carte étroite : la date passe sous « Lu le » plutôt que d'être coupée.
                "font-body inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs",
                className,
            )}
        >
            <Tooltip content={finishedAt ? null : hint}>
                <label
                    htmlFor={inputId}
                    className={cn(
                        "inline-flex shrink-0 items-center gap-1",
                        finishedAt ? "text-muted-foreground" : "text-primary",
                    )}
                >
                    <LuCalendarCheck size={12} aria-hidden="true" />
                    Lu le
                </label>
            </Tooltip>
            {!finishedAt && (
                <span id={hintId} className="sr-only">
                    {hint}
                </span>
            )}
            <input
                id={inputId}
                type="date"
                value={finishedAt ?? ""}
                max={todayInputValue()}
                disabled={disabled}
                aria-describedby={finishedAt ? undefined : hintId}
                onChange={(event) =>
                    onChange?.(userBookId, event.target.value || null)
                }
                className={cn(
                    "border-input-border bg-input text-foreground focus-visible:ring-ring h-6 max-w-full rounded-md border px-1.5 text-xs [color-scheme:dark] focus-visible:outline-none focus-visible:ring-2",
                    !finishedAt && "border-primary/50",
                )}
            />
        </div>
    );
}
