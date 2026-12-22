import { ReactNode, Ref } from "react";
import { IconType } from "react-icons";
import {
    LuCircleAlert,
    LuCircleCheck,
    LuInfo,
    LuTriangleAlert,
} from "react-icons/lu";
import { cn } from "@/lib/utils";

const TONES = {
    info: {
        box: "border-info-border bg-info-surface",
        icon: "text-info",
        text: "text-muted-foreground",
        Icon: LuInfo,
    },
    success: {
        box: "border-success-border bg-success-surface",
        icon: "text-success",
        text: "text-muted-foreground",
        Icon: LuCircleCheck,
    },
    warning: {
        box: "border-warning-border bg-warning-surface",
        icon: "text-warning",
        text: "text-warning",
        Icon: LuTriangleAlert,
    },
    error: {
        box: "border-error-border bg-error-surface",
        icon: "text-error",
        text: "text-error",
        Icon: LuCircleAlert,
    },
} as const;

export type StateNoteTone = keyof typeof TONES;

/**
 * Encart d'état (icône + message) posé dans un contenu, porté par les tokens
 * d'état : précision d'un dialogue de confirmation, avertissement d'un
 * récapitulatif. Avec `title`, encart plus aéré, message en texte secondaire
 * (écrans de compte, `AuthNotice`). Pour un message de page, `Banner`.
 */
export default function StateNote({
    tone,
    title,
    icon,
    role,
    ref,
    className,
    children,
}: {
    tone: StateNoteTone;
    /** Titre en gras au-dessus du message. */
    title?: string;
    /** Remplace l'icône du ton (cadenas d'une donnée privée…). */
    icon?: IconType;
    /** `alert` ou `status` quand l'encart apparaît après une action. */
    role?: "alert" | "status";
    /** Pour amener le focus sur l'encart (refus d'un fichier). */
    ref?: Ref<HTMLDivElement>;
    className?: string;
    children?: ReactNode;
}) {
    const style = TONES[tone];
    const Icon = icon ?? style.Icon;
    return (
        <div
            ref={ref}
            tabIndex={ref ? -1 : undefined}
            role={role}
            className={cn(
                "focus-visible:ring-ring flex items-start rounded-lg border focus:outline-none focus-visible:ring-2",
                title ? "gap-3 px-4 py-3.5" : "gap-2.5 px-3 py-2.5",
                style.box,
                className,
            )}
        >
            <Icon
                size={title ? 18 : 16}
                className={cn("mt-0.5 shrink-0", style.icon)}
                aria-hidden="true"
            />
            {title ? (
                <div className="flex min-w-0 flex-col gap-1.5">
                    <p className="text-foreground text-sm font-semibold">
                        {title}
                    </p>
                    {children && (
                        <div className="text-muted-foreground text-sm leading-relaxed">
                            {children}
                        </div>
                    )}
                </div>
            ) : (
                <p className={cn("text-sm leading-snug", style.text)}>
                    {children}
                </p>
            )}
        </div>
    );
}
