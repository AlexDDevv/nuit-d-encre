import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { cn } from "@/lib/utils";
import { LayoutButtonsProps, LayoutOptions } from "@/types/types";
import { LuSheet, LuLayoutList, LuLibraryBig } from "react-icons/lu";

const LAYOUT_OPTIONS: LayoutOptions[] = [
    {
        icon: LuSheet,
        label: "Disposer votre bibliothèque personnelle en grille",
        tip: "Grille",
        value: "grid",
    },
    {
        icon: LuLayoutList,
        label: "Disposer votre bibliothèque personnelle en liste",
        tip: "Liste",
        value: "list",
    },
    {
        icon: LuLibraryBig,
        label: "Disposer votre bibliothèque personnelle en étagère",
        tip: "Étagère",
        value: "shelf",
    },
];

export default function LayoutButtons({
    activeLayout,
    onLayoutChange,
}: LayoutButtonsProps) {
    return (
        <div
            role="group"
            aria-label="Disposition de la bibliothèque"
            className="border-border bg-popover/50 inline-flex h-10 items-center gap-1 rounded-md border-2 p-1"
        >
            {LAYOUT_OPTIONS.map(({ icon: Icon, label, tip, value }) => {
                const active = activeLayout === value;
                return (
                    <Tooltip key={value} content={tip}>
                        <button
                            type="button"
                            aria-label={label}
                            aria-pressed={active}
                            onClick={() => onLayoutChange(value)}
                            className={cn(
                                "focus-visible:ring-ring inline-flex cursor-pointer items-center rounded-sm px-2.5 py-1.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 [&_svg]:h-4 [&_svg]:w-4",
                                active
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:text-primary",
                            )}
                        >
                            <Icon aria-hidden="true" />
                        </button>
                    </Tooltip>
                );
            })}
        </div>
    );
}
