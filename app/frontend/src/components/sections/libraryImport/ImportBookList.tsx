import RatingStars from "@/components/sections/library/UI/RatingStars";
import StatusPill from "@/components/sections/library/UI/StatusPill";
import { formatReadingDate } from "@/lib/readingDate";
import { ImportBookViewProps } from "@/types/types";
import ImportBookRow from "./ImportBookRow";

/** Livres du fichier en lignes (téléphone, tablette). */
export default function ImportBookList({
    books,
    showRatings,
}: ImportBookViewProps) {
    return (
        <ul>
            {books.map((book, i) => (
                <ImportBookRow key={i} title={book.title} author={book.author}>
                    <div className="text-muted-foreground font-body flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
                        <StatusPill status={book.status} />
                        {book.status === "READ" && (
                            <span>
                                {book.finishedAt
                                    ? `Lu le ${formatReadingDate(book.finishedAt)}`
                                    : "Date inconnue"}
                            </span>
                        )}
                        {showRatings && book.rating !== null && (
                            <RatingStars
                                value={book.rating}
                                size="sm"
                                readOnly
                            />
                        )}
                    </div>
                </ImportBookRow>
            ))}
        </ul>
    );
}
