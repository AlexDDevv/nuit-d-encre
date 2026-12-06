import { cn } from "@/lib/utils";
import { EyebrowProps } from "@/types/types";

/** Surtitre en petites capitales dorées, au-dessus d'un titre. */
export default function Eyebrow({
    children,
    className,
    ...props
}: EyebrowProps) {
    return (
        <p
            {...props}
            className={cn(
                "text-xxs tracking-caps text-gold-muted font-mono uppercase",
                className,
            )}
        >
            {children}
        </p>
    );
}
