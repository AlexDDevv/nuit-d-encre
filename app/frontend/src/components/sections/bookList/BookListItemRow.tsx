import { Link } from "react-router-dom";
import { LuArrowDown, LuArrowUp, LuFeather, LuTrash2 } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import BookCover from "@/components/sections/book/BookCover";
import StatusPill from "@/components/sections/library/UI/StatusPill";
import { slugify } from "@/lib/utils";
import { BookListItemRowProps } from "@/types/types";

/**
 * Un livre d'une liste : rang, couverture, statut du lecteur qui regarde et
 * mot du propriétaire. Le propriétaire le déplace, le commente ou le retire.
 */
export default function BookListItemRow({
    item,
    editable,
    showStatus,
    isFirst,
    isLast,
    busy,
    onMove,
    onEditNote,
    onRemove,
}: BookListItemRowProps) {
    const { book } = item;
    const author = `${book.author.firstname} ${book.author.lastname}`;
    const status = book.myUserBook?.status;

    return (
        <li className="border-border bg-card flex flex-col gap-3 rounded-xl border-2 p-3 md:flex-row md:items-start md:gap-5 md:p-4">
            <div className="flex min-w-0 flex-1 items-start gap-3 md:gap-4">
                <span
                    aria-label={`Position ${item.position + 1}`}
                    className="text-primary/70 font-quote w-6 shrink-0 pt-1 text-center text-xl"
                >
                    {item.position + 1}
                </span>
                <Link
                    to={`/books/${book.id}-${slugify(book.title)}`}
                    aria-label={`Voir ${book.title}`}
                    className="focus-visible:ring-ring shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2"
                >
                    <BookCover
                        coverUrl={book.coverUrl}
                        title={book.title}
                        author={author}
                        compact
                        className="aspect-2/3 bg-background shadow-cover md:w-21 w-16 rounded-sm"
                    />
                </Link>
                <div className="min-w-0 flex-1">
                    <Link
                        to={`/books/${book.id}-${slugify(book.title)}`}
                        className="text-foreground hover:text-primary focus-visible:ring-ring font-title rounded-sm text-base font-medium leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 md:text-lg"
                    >
                        {book.title}
                    </Link>
                    <p className="text-muted-foreground font-body mt-1 text-sm">
                        {author}
                    </p>
                    {showStatus && status && (
                        <div className="mt-2.5">
                            <StatusPill status={status} />
                        </div>
                    )}
                    {item.note && (
                        <p className="text-foreground/85 font-quote border-primary/40 mt-3 max-w-prose whitespace-pre-wrap border-l-2 pl-3 text-base italic">
                            {item.note}
                        </p>
                    )}
                </div>
            </div>

            {editable && (
                <div className="border-hairline flex items-center gap-2 border-t border-dashed pt-3 md:border-t-0 md:pt-0">
                    <Button
                        variant="outline"
                        size="icon"
                        className="size-11 md:size-10"
                        disabled={busy || isFirst}
                        onClick={() => onMove(-1)}
                        ariaLabel={`Monter ${book.title}`}
                    >
                        <LuArrowUp aria-hidden="true" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        className="size-11 md:size-10"
                        disabled={busy || isLast}
                        onClick={() => onMove(1)}
                        ariaLabel={`Descendre ${book.title}`}
                    >
                        <LuArrowDown aria-hidden="true" />
                    </Button>
                    <Button
                        variant="text"
                        size="sm"
                        className="h-11 md:h-10"
                        leftIcon={<LuFeather aria-hidden="true" />}
                        disabled={busy}
                        onClick={onEditNote}
                    >
                        {item.note ? "Modifier le mot" : "Ajouter un mot"}
                    </Button>
                    <Button
                        variant="destructiveGhost"
                        size="icon"
                        className="ml-auto size-11 md:ml-0 md:size-10"
                        disabled={busy}
                        onClick={onRemove}
                        ariaLabel={`Retirer ${book.title} de la liste`}
                    >
                        <LuTrash2 aria-hidden="true" />
                    </Button>
                </div>
            )}
        </li>
    );
}
