import { cn } from "@/lib/utils";
import { ImportBookRowProps } from "@/types/types";

/** Ligne d'un livre du fichier : titre, auteur, puis statut ou action. */
export default function ImportBookRow({
    title,
    author,
    className,
    children,
}: ImportBookRowProps) {
    return (
        <li
            className={cn(
                "border-hairline flex flex-col gap-2 border-b border-dashed py-3 last:border-b-0",
                className,
            )}
        >
            <div className="wrap-anywhere min-w-0">
                <p className="text-foreground font-title text-pretty text-base font-medium leading-snug">
                    {title}
                </p>
                <p className="text-muted-foreground font-body text-sm">
                    {author}
                </p>
            </div>
            {children}
        </li>
    );
}
