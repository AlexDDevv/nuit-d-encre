import { Switch } from "@/components/UI/Switch/Switch";
import { SwitchRowProps } from "@/types/types";

/** Réglage tout-ou-rien d'un formulaire : libellé, précision, interrupteur. */
export default function SwitchRow({
    id,
    label,
    description,
    icon: Icon,
    checked,
    disabled,
    onCheckedChange,
}: SwitchRowProps) {
    const descriptionId = `${id}-description`;
    return (
        <div className="flex min-h-14 items-center justify-between gap-3 py-2">
            <span className="flex flex-col">
                <span
                    id={id}
                    className="text-foreground font-body inline-flex items-center gap-2 text-sm font-bold"
                >
                    <Icon
                        size={13}
                        aria-hidden="true"
                        className="text-gold-muted"
                    />
                    {label}
                </span>
                <span
                    id={descriptionId}
                    className="text-muted-foreground font-body text-xs"
                >
                    {description}
                </span>
            </span>
            <Switch
                checked={checked}
                disabled={disabled}
                aria-labelledby={id}
                aria-describedby={descriptionId}
                onCheckedChange={onCheckedChange}
            />
        </div>
    );
}
