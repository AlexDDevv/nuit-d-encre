import { ReactNode } from "react";
import IconMedallion from "@/components/UI/IconMedallion";
import { cn } from "@/lib/utils";

export default function EmptyStateCard({
    icon,
    title,
    description,
    align = "start",
    iconSize = "sm",
    titleAs: Title = "p",
    actions,
}: {
    icon: ReactNode;
    title: ReactNode;
    description: ReactNode;
    align?: "start" | "center";
    iconSize?: "sm" | "md";
    /** `h2` quand la carte tient lieu de contenu de la page. */
    titleAs?: "p" | "h2";
    /** Boutons sous la description : empilés au téléphone, puis en ligne. */
    actions?: ReactNode;
}) {
    const centered = align === "center";
    return (
        <div
            className={cn(
                "border-border bg-sunken/40 flex flex-col gap-3 rounded-xl border-2 border-dashed px-6",
                centered
                    ? "items-center py-16 text-center"
                    : "items-start py-12",
            )}
        >
            <IconMedallion size={iconSize}>{icon}</IconMedallion>
            <Title
                className={cn(
                    "text-foreground/85 font-quote text-lg italic",
                    !centered && "leading-snug",
                )}
            >
                {title}
            </Title>
            <p className="text-muted-foreground font-body text-sm">
                {description}
            </p>
            {actions && (
                <div
                    className={cn(
                        "mt-2 flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap",
                        centered && "sm:justify-center",
                    )}
                >
                    {actions}
                </div>
            )}
        </div>
    );
}
