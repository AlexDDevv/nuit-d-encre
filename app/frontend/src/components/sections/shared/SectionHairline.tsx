import { cn } from "@/lib/utils";

/** Intertitre discret suivi d'un filet ; `h2` quand il ouvre une section. */
export default function SectionHairline({
    label,
    as: Tag = "span",
}: {
    label: string;
    as?: "span" | "h2";
}) {
    return (
        <div className="flex items-center gap-2.5">
            <Tag
                className={cn(
                    "font-quote text-gold-muted italic",
                    Tag === "h2" ? "text-lg" : "text-sm",
                )}
            >
                {label}
            </Tag>
            <span className="bg-primary/20 h-px flex-1" />
        </div>
    );
}
