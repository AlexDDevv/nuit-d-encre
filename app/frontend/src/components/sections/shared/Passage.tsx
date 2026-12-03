import { cn } from "@/lib/utils";
import { PassageProps } from "@/types/types";

/** Passage en italique, filet doré à gauche : citation, mot sur un livre. */
export default function Passage({
    children,
    as: Tag = "blockquote",
    className,
}: PassageProps) {
    return (
        <Tag
            className={cn(
                "text-foreground/85 font-quote border-primary/40 whitespace-pre-wrap border-l-2 pl-3 text-base italic",
                className,
            )}
        >
            {children}
        </Tag>
    );
}
