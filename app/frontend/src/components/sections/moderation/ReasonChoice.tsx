import { REPORT_REASON_LABELS } from "@/lib/report";
import { cn } from "@/lib/utils";
import { ReasonChoiceProps } from "@/types/types";

/** Choix d'un motif, en boutons radio de 44 px (signalement, masquage). */
export default function ReasonChoice({
    name,
    legend,
    reasons,
    value,
    onChange,
    disabled,
    counts,
}: ReasonChoiceProps) {
    return (
        <fieldset className="flex flex-col gap-1.5">
            <legend className="text-foreground font-body mb-1.5 text-sm font-bold">
                {legend}
            </legend>
            {reasons.map((reason) => (
                <label
                    key={reason}
                    className={cn(
                        "border-border has-[:focus-visible]:ring-primary/50 font-body flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3.5 text-sm transition-colors has-[:focus-visible]:ring-2",
                        value === reason
                            ? "border-primary/60 bg-primary/10 text-foreground"
                            : "text-foreground/85 hover:bg-muted/30",
                    )}
                >
                    <input
                        type="radio"
                        name={name}
                        value={reason}
                        checked={value === reason}
                        disabled={disabled}
                        onChange={() => onChange(reason)}
                        className="accent-primary size-4 focus:outline-none"
                    />
                    <span className="flex-1">
                        {REPORT_REASON_LABELS[reason]}
                    </span>
                    {counts?.[reason] != null && (
                        <span className="text-muted-foreground font-mono text-xs">
                            {counts[reason]}
                        </span>
                    )}
                </label>
            ))}
        </fieldset>
    );
}
