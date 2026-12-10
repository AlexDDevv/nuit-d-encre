import { cn } from "@/lib/utils";
import { useScrollFade } from "@/hooks/scroll/useScrollFade";
import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { SegmentedTabsProps } from "@/types/types";

/**
 * Bascule segmentée dorée (rôle `tablist`) : une option active enfoncée, les
 * autres discrètes. Réutilisée par le fil (Abonnements/Communauté) et l'édition
 * de profil (Informations/Sécurité). Une option peut être désactivée (verrou).
 * `scrollable` : défile en largeur quand la place manque, avec le fondu des
 * zones qui défilent sur le bord qui cache des onglets.
 */
export default function SegmentedTabs<T extends string>({
    options,
    value,
    onChange,
    ariaLabel,
    fullWidth = false,
    scrollable = false,
    className,
}: SegmentedTabsProps<T>) {
    const scrollRef = useScrollFade<HTMLDivElement>("x");

    return (
        <div
            ref={scrollable ? scrollRef : undefined}
            role="tablist"
            aria-label={ariaLabel}
            className={cn(
                "border-border bg-popover flex items-center gap-1 rounded-lg border-2 p-1",
                fullWidth && "w-full",
                scrollable &&
                    "scroll-fade-x no-scrollbar max-w-full overflow-x-auto",
                className,
            )}
        >
            {options.map((option) => {
                const Icon = option.icon;
                const active = !option.disabled && value === option.value;
                return (
                    <Tooltip key={option.value} content={option.tooltip}>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={active}
                            // aria-disabled plutôt que disabled : l'option reste
                            // atteignable et sa bulle explique pourquoi elle est fermée.
                            aria-disabled={option.disabled || undefined}
                            onClick={() =>
                                !option.disabled && onChange(option.value)
                            }
                            className={cn(
                                "font-body focus-visible:ring-primary/70 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-bold tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2",
                                fullWidth && "flex-1",
                                active
                                    ? "bg-primary text-primary-foreground shadow-sm"
                                    : option.disabled
                                      ? "text-muted-foreground/40 cursor-not-allowed"
                                      : "text-muted-foreground hover:text-foreground cursor-pointer",
                            )}
                        >
                            {Icon && <Icon size={14} aria-hidden="true" />}
                            {option.label}
                        </button>
                    </Tooltip>
                );
            })}
        </div>
    );
}
