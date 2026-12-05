import { Link } from "react-router-dom";
import { interactiveCardShell } from "@/components/UI/cardShell";
import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import ListMosaic from "./ListMosaic";
import ListVisibilityBadge from "./ListVisibilityBadge";
import { bookCountLabel, bookListPath } from "@/lib/bookList";
import { formatRelativeDate } from "@/lib/profileActivity";
import { cn } from "@/lib/utils";
import { BookListCardProps } from "@/types/types";

/** Carte d'une de mes listes (vue Listes de la bibliothèque). */
export default function BookListCard({ list }: BookListCardProps) {
    const isNew = list.createdAt === list.updatedAt;
    const date = `${isNew ? "Créée" : "Modifiée"} ${formatRelativeDate(list.updatedAt)}`;
    return (
        <Link
            to={bookListPath(list)}
            className={cn(interactiveCardShell, "flex flex-col")}
        >
            <div className="bg-sunken/60 aspect-5/4 relative">
                <ListMosaic books={list.previewBooks} />
                <span className="absolute left-2 top-2">
                    <ListVisibilityBadge isPrivate={list.isPrivate} overlay />
                </span>
            </div>
            <div className="flex flex-1 flex-col gap-1.5 p-3">
                <TruncatedTooltip>
                    <span className="text-foreground group-hover:text-primary font-title line-clamp-2 text-base font-medium leading-snug transition-colors">
                        {list.name}
                    </span>
                </TruncatedTooltip>
                <span className="text-muted-foreground font-body mt-auto flex flex-wrap gap-x-2 text-xs">
                    <b className="text-foreground/85 font-bold">
                        {bookCountLabel(list.itemCount)}
                    </b>
                    <span>{date}</span>
                </span>
            </div>
        </Link>
    );
}
