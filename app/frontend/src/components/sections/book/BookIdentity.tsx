import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import Eyebrow from "@/components/UI/Eyebrow";
import BookCover from "./BookCover";
import { BookIdentityProps } from "@/types/types";

/**
 * Petite couverture, titre et auteur : rappel du livre dans un dialogue ou un
 * en-tête. En `span`, pour pouvoir se poser dans un lien.
 */
export default function BookIdentity({
    title,
    author,
    coverUrl,
    eyebrow,
}: BookIdentityProps) {
    return (
        <span className="flex min-w-0 items-center gap-3">
            <BookCover
                coverUrl={coverUrl}
                title={title}
                author={author}
                compact
                className="aspect-2/3 bg-background w-11 shrink-0 rounded-md"
            />
            <span className="min-w-0">
                {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                <TruncatedTooltip>
                    <span className="font-quote text-foreground group-hover:text-primary block truncate text-lg italic leading-snug transition-colors">
                        {title}
                    </span>
                </TruncatedTooltip>
                <TruncatedTooltip>
                    <span className="text-muted-foreground font-body block truncate text-xs">
                        {author}
                    </span>
                </TruncatedTooltip>
            </span>
        </span>
    );
}
