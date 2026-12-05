import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { useRef } from "react";
import type { IconType } from "react-icons";
import { LuPencil, LuPower, LuTrash2 } from "react-icons/lu";
import Icon from "@/components/UI/Icon/Icon";
import { Label } from "@/components/UI/form/Label";
import { variantConfig } from "@/components/UI/Banner/Banner.styles";
import type { BannerEditorVariant, SavedBanner } from "@/types/types";

/** Ordre d'affichage et libellé/anneau propres à chaque variante. Les couleurs
 * (accent, bordure, teinte, fond d'icône, glyphe) sont reprises du composant
 * Banner pour rester strictement cohérentes. */
const VARIANT_ORDER: BannerEditorVariant[] = [
    "info",
    "success",
    "warning",
    "error",
];

const VARIANT_META: Record<
    BannerEditorVariant,
    { label: string; ring: string }
> = {
    info: { label: "Info", ring: "var(--color-info)" },
    success: { label: "Succès", ring: "var(--color-success)" },
    warning: { label: "Avertissement", ring: "var(--color-warning)" },
    error: { label: "Erreur", ring: "var(--color-error)" },
};

/** Champ étiqueté : intitulé en capitales, icône dorée, indication facultative. */
export function Field({
    icon: I,
    label,
    htmlFor,
    hint,
    optional,
    children,
}: {
    icon?: IconType;
    label: string;
    htmlFor?: string;
    hint?: string;
    optional?: boolean;
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-2">
            <Label
                htmlFor={htmlFor}
                className="font-body text-muted-foreground tracking-label flex items-center gap-2 text-xs font-bold uppercase"
            >
                {I && <I className="text-primary/70" />}
                {label}
                {optional && (
                    <span className="font-body text-xxs text-muted-foreground/75 font-medium normal-case tracking-normal">
                        facultatif
                    </span>
                )}
            </Label>
            {children}
            {hint && (
                <p className="font-body text-muted-foreground/75 text-xs leading-snug">
                    {hint}
                </p>
            )}
        </div>
    );
}

/** Sélecteur d'état : quatre segments teintés (radiogroup, navigation fléchée). */
export function StateSelector({
    value,
    onChange,
}: {
    value: BannerEditorVariant;
    onChange: (next: BannerEditorVariant) => void;
}) {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);

    const onKey = (e: React.KeyboardEvent) => {
        const i = VARIANT_ORDER.indexOf(value);
        let next: number | null = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown")
            next = (i + 1) % VARIANT_ORDER.length;
        if (e.key === "ArrowLeft" || e.key === "ArrowUp")
            next = (i - 1 + VARIANT_ORDER.length) % VARIANT_ORDER.length;
        if (next != null) {
            e.preventDefault();
            onChange(VARIANT_ORDER[next]);
            refs.current[next]?.focus();
        }
    };

    return (
        // Tabulation itinérante : le radio coché porte le focus, les flèches
        // déplacent la sélection. Le groupe lui-même n'a pas à être focusable.
        // eslint-disable-next-line jsx-a11y/interactive-supports-focus
        <div
            role="radiogroup"
            aria-label="État de la bannière"
            onKeyDown={onKey}
            className="@2xl:grid-cols-4 grid grid-cols-2 gap-2.5"
        >
            {VARIANT_ORDER.map((key, idx) => {
                const v = variantConfig[key];
                const meta = VARIANT_META[key];
                const on = value === key;
                return (
                    <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        ref={(el) => {
                            refs.current[idx] = el;
                        }}
                        tabIndex={on ? 0 : -1}
                        onClick={() => onChange(key)}
                        className="focus-visible:ring-primary/50 focus-visible:ring-offset-card group relative flex cursor-pointer items-center gap-2.5 rounded-lg border-2 px-3 py-2.5 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                        style={{
                            borderColor: on ? meta.ring : "hsl(0 0% 24%)",
                            background: on ? v.tint : "hsl(20 3% 16% / 0.6)",
                            boxShadow: on
                                ? `0 0 0 1px ${meta.ring} inset, 0 10px 26px -18px ${v.accent}`
                                : "none",
                        }}
                    >
                        <span
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-full transition-transform duration-200 group-hover:scale-105"
                            style={{
                                background: v.iconBg,
                                color: v.accent,
                                border: `1px solid ${v.border}`,
                            }}
                        >
                            <Icon name={v.icon} />
                        </span>
                        <span
                            className="font-body min-w-0 text-xs font-bold leading-tight"
                            style={{
                                color: on
                                    ? "hsl(43 59% 88%)"
                                    : "var(--color-muted-foreground)",
                            }}
                        >
                            {meta.label}
                        </span>
                        {on && (
                            <span
                                className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full"
                                style={{ background: v.accent }}
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}

/** Ligne d'une bannière enregistrée : médaillon, libellé, statut, actions. */
export function SavedBannerRow({
    item,
    isActive,
    onReactivate,
    onLoad,
    onDelete,
}: {
    item: SavedBanner;
    isActive: boolean;
    onReactivate: () => void;
    onLoad: () => void;
    onDelete: () => void;
}) {
    const v = variantConfig[item.variant];
    const meta = VARIANT_META[item.variant];
    return (
        <div className="border-border bg-popover/50 hover:border-primary/40 group flex items-start gap-3 rounded-xl border-2 p-3.5 transition-all duration-200">
            <span
                className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full"
                style={{
                    background: v.iconBg,
                    color: v.accent,
                    border: `1px solid ${v.border}`,
                }}
            >
                <Icon name={v.icon} size={15} />
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <span
                        className="font-body text-xxs rounded-full border px-2 py-px font-bold uppercase tracking-widest"
                        style={{
                            borderColor: v.border,
                            color: v.accent,
                            background: v.tint,
                        }}
                    >
                        {meta.label}
                    </span>
                    {isActive && (
                        <span className="border-primary/45 bg-primary/12 font-body text-xxs text-primary inline-flex items-center gap-1 rounded-full border px-2 py-px font-bold uppercase tracking-widest">
                            <span className="bg-primary h-1.5 w-1.5 animate-pulse rounded-full" />{" "}
                            En ligne
                        </span>
                    )}
                    <span className="font-body text-muted-foreground/75 ml-auto shrink-0 text-xs">
                        {item.date}
                    </span>
                </div>
                <TruncatedTooltip>
                    <p className="font-body text-foreground mt-1.5 truncate text-sm font-bold">
                        {item.title}
                    </p>
                </TruncatedTooltip>
                {item.content && (
                    <TruncatedTooltip>
                        <p className="font-body text-muted-foreground mt-0.5 line-clamp-2 text-xs leading-snug">
                            {item.content}
                        </p>
                    </TruncatedTooltip>
                )}
                <div className="mt-2.5 flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onLoad}
                        className="border-border font-body text-muted-foreground hover:border-primary/55 hover:text-primary focus-visible:ring-primary/40 inline-flex items-center gap-1.5 rounded-md border-2 bg-transparent px-2.5 py-1 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2"
                    >
                        <LuPencil size={12} /> Charger
                    </button>
                    <button
                        type="button"
                        onClick={onDelete}
                        className="border-destructive/45 font-body text-error hover:bg-destructive focus-visible:ring-destructive/40 inline-flex items-center gap-1.5 rounded-md border-2 bg-transparent px-2.5 py-1 text-xs font-bold transition-colors hover:text-white focus:outline-none focus-visible:ring-2"
                    >
                        <LuTrash2 size={12} /> Supprimer
                    </button>
                    {!isActive && (
                        <button
                            type="button"
                            onClick={onReactivate}
                            className="border-primary/55 bg-primary/10 font-body text-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary/40 inline-flex items-center gap-1.5 rounded-md border-2 px-2.5 py-1 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2"
                        >
                            <LuPower size={12} /> Réactiver
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
