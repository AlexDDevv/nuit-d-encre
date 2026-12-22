import { formatNumber } from "@/lib/format";
import { ReactNode } from "react";
import { IconType } from "react-icons";
import { LuCircleAlert, LuCircleCheck } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { fieldMessageId } from "@/lib/fieldIds";

/**
 * Compteur de caractères - ambre à l'approche de la limite, rouge au-delà.
 * Un lecteur d'écran n'est prévenu qu'au changement d'état (proche, dépassé),
 * pas à chaque frappe.
 */
export function CharCounter({ value, max }: { value: number; max: number }) {
    const over = value > max;
    const near = !over && value >= max * 0.9;

    return (
        <span
            className={cn(
                "text-xxs font-mono tabular-nums tracking-wide transition-colors duration-200",
                over
                    ? "text-error"
                    : near
                      ? "text-warning"
                      : "text-muted-foreground/75",
            )}
        >
            {formatNumber(value)} / {formatNumber(max)}
            <span className="sr-only" aria-live="polite">
                {over
                    ? "Limite de caractères dépassée"
                    : near
                      ? "Limite de caractères bientôt atteinte"
                      : ""}
            </span>
        </span>
    );
}

type FieldShellProps = {
    htmlFor: string;
    label: string;
    icon?: IconType;
    required?: boolean;
    error?: string;
    /** Message de succès, affiché seulement sans erreur. */
    success?: string;
    hint?: string;
    counter?: { value: number; max: number };
    className?: string;
    children: ReactNode;
};

/**
 * Habillage d'un champ de l'atelier : libellé mono, icône en préfixe, compteur,
 * message d'erreur (ou indice). Le contrôle (Input/Textarea/TypeSelect) est passé
 * en `children` ; l'icône se centre sur la première ligne du contrôle (`h-10`,
 * hauteur des champs de `fieldVariants`).
 */
export default function FieldShell({
    htmlFor,
    label,
    icon: Icon,
    required,
    error,
    success,
    hint,
    counter,
    className,
    children,
}: FieldShellProps) {
    return (
        <div className={cn("flex flex-col gap-1.5", className)}>
            <div className="flex items-end justify-between gap-3">
                <label
                    htmlFor={htmlFor}
                    className="text-primary/65 text-xxs tracking-caps font-mono font-medium uppercase"
                >
                    {label}
                    {required && <span className="text-primary/65"> *</span>}
                </label>
                {counter && (
                    <CharCounter value={counter.value} max={counter.max} />
                )}
            </div>

            <div className="group relative">
                {Icon && (
                    <span className="text-primary/45 group-focus-within:text-primary pointer-events-none absolute left-3.5 top-0 z-10 flex h-10 items-center transition-colors duration-200">
                        <Icon size={17} aria-hidden="true" />
                    </span>
                )}
                {children}
            </div>

            {error ? (
                <span
                    id={fieldMessageId(htmlFor)}
                    role="alert"
                    className="text-error flex items-start gap-1.5 text-xs"
                >
                    <LuCircleAlert
                        size={13}
                        className="mt-px shrink-0"
                        aria-hidden="true"
                    />
                    {error}
                </span>
            ) : success ? (
                <span
                    id={fieldMessageId(htmlFor)}
                    role="status"
                    className="text-success flex items-start gap-1.5 text-xs"
                >
                    <LuCircleCheck
                        size={13}
                        className="mt-px shrink-0"
                        aria-hidden="true"
                    />
                    {success}
                </span>
            ) : hint ? (
                <span
                    id={fieldMessageId(htmlFor)}
                    className="text-muted-foreground/75 font-quote text-xs italic"
                >
                    {hint}
                </span>
            ) : null}
        </div>
    );
}
