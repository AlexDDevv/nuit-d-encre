import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { Link } from "react-router-dom";
import { LuChevronRight } from "react-icons/lu";
import ListCoverStack from "./ListCoverStack";
import ListVisibilityBadge from "./ListVisibilityBadge";
import { bookCountLabel, bookListPath } from "@/lib/bookList";
import { BookListLinkRowProps } from "@/types/types";

/** Ligne cliquable d'une liste (section Listes du profil). */
export default function BookListLinkRow({
    list,
    showVisibility = false,
}: BookListLinkRowProps) {
    return (
        <Link
            to={bookListPath(list)}
            className="hover:bg-muted/40 focus-visible:ring-ring group flex min-h-16 items-center gap-3 px-4 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2"
        >
            <ListCoverStack books={list.previewBooks} />
            <span className="min-w-0 flex-1">
                <TruncatedTooltip>
                    <span className="text-foreground group-hover:text-primary font-title block truncate text-base font-medium transition-colors">
                        {list.name}
                    </span>
                </TruncatedTooltip>
                <span className="text-muted-foreground font-body mt-1 flex flex-wrap items-center gap-2 text-xs">
                    {bookCountLabel(list.itemCount)}
                    {showVisibility && list.isPrivate && (
                        <ListVisibilityBadge isPrivate />
                    )}
                </span>
            </span>
            <LuChevronRight
                size={16}
                className="text-muted-foreground group-hover:text-primary shrink-0"
                aria-hidden="true"
            />
        </Link>
    );
}
