import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { KickerProps } from "@/types/types";

/**
 * Surtitre en Garamond italique précédé d'un filet doré, au-dessus d'un titre
 * de page ou de section. `to` en fait un lien de retour.
 */
export default function Kicker({ children, to, className }: KickerProps) {
    const text = "font-quote text-gold-muted text-sm italic tracking-wide";
    return (
        <div className={cn("flex items-center gap-2.5", className)}>
            <span aria-hidden="true" className="bg-primary/50 h-px w-8" />
            {to ? (
                <Link
                    to={to}
                    className={cn(
                        text,
                        "hover:text-primary focus-visible:ring-ring inline-flex min-h-11 items-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2",
                    )}
                >
                    {children}
                </Link>
            ) : (
                <span className={text}>{children}</span>
            )}
        </div>
    );
}
