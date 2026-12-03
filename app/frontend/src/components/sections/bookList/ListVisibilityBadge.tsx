import { LuGlobe, LuLock } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { ListVisibilityBadgeProps } from "@/types/types";

/** « Publique » ou « Pour moi seul », sur la mosaïque ou en ligne. */
export default function ListVisibilityBadge({
    isPrivate,
    overlay = false,
}: ListVisibilityBadgeProps) {
    const Icon = isPrivate ? LuLock : LuGlobe;
    return (
        <span
            className={cn(
                "font-body inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-bold",
                isPrivate
                    ? "border-border text-muted-foreground"
                    : "border-primary/40 text-primary",
                overlay ? "bg-ink/72 backdrop-blur-sm" : "bg-popover/60",
            )}
        >
            <Icon size={12} aria-hidden="true" />
            {isPrivate ? "Pour moi seul" : "Publique"}
        </span>
    );
}
