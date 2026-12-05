import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { Link } from "react-router-dom";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import { interactiveCardShell } from "@/components/UI/cardShell";
import ListCoverStack from "./ListCoverStack";
import { bookCountLabel, bookListPath } from "@/lib/bookList";
import { cn } from "@/lib/utils";
import { BookListCardProps } from "@/types/types";

/** Liste d'un lecteur, en vignette (fiche livre) : couvertures, nom, auteur. */
export default function BookListMiniCard({ list }: BookListCardProps) {
    return (
        <Link
            to={bookListPath(list)}
            className={cn(interactiveCardShell, "flex items-center gap-3 p-3")}
        >
            <ListCoverStack books={list.previewBooks} />
            <span className="min-w-0">
                <TruncatedTooltip>
                    <span className="text-foreground group-hover:text-primary font-title line-clamp-2 text-base font-medium leading-snug transition-colors">
                        {list.name}
                    </span>
                </TruncatedTooltip>
                <span className="text-muted-foreground font-body mt-1.5 flex items-center gap-1.5 text-xs">
                    <ReaderAvatar
                        userName={list.owner.userName}
                        avatar={list.owner.avatar}
                        tone="deep"
                        className="text-xxs size-5"
                    />
                    <TruncatedTooltip>
                        <span className="truncate">{list.owner.userName}</span>
                    </TruncatedTooltip>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">
                        {bookCountLabel(list.itemCount)}
                    </span>
                </span>
            </span>
        </Link>
    );
}
