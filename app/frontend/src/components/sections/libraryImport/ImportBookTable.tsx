import Card from "@/components/UI/Card";
import RatingStars from "@/components/sections/library/UI/RatingStars";
import StatusPill from "@/components/sections/library/UI/StatusPill";
import { formatReadingDate } from "@/lib/readingDate";
import { ImportBookViewProps } from "@/types/types";

/** Livres du fichier en tableau (grand écran). */
export default function ImportBookTable({
    books,
    showRatings,
}: ImportBookViewProps) {
    const columns = ["Titre", "Auteur", "Statut", "Lu le"];
    if (showRatings) columns.push("Votre note");

    return (
        <Card className="overflow-hidden">
            <table className="font-body text-muted-foreground w-full text-left text-sm">
                <caption className="sr-only">Livres de votre fichier</caption>
                <thead className="bg-sunken/50 border-border border-b">
                    <tr>
                        {columns.map((label) => (
                            <th
                                key={label}
                                scope="col"
                                className="text-subtle-foreground tracking-label text-xxs whitespace-nowrap px-3 py-2.5 font-mono font-normal uppercase"
                            >
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-border wrap-break-word divide-y">
                    {books.map((book, i) => (
                        <tr key={i}>
                            <th
                                scope="row"
                                className="text-foreground font-title px-3 py-2.5 text-base font-medium leading-snug"
                            >
                                {book.title}
                            </th>
                            <td className="px-3 py-2.5">{book.author}</td>
                            <td className="px-3 py-2.5">
                                <StatusPill status={book.status} />
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5">
                                {book.status === "READ" &&
                                    (book.finishedAt
                                        ? formatReadingDate(
                                              book.finishedAt,
                                              "short",
                                          )
                                        : "Date inconnue")}
                            </td>
                            {showRatings && (
                                <td className="px-3 py-2.5">
                                    {book.rating !== null && (
                                        <RatingStars
                                            value={book.rating}
                                            size="sm"
                                            readOnly
                                            className="gap-0.5"
                                        />
                                    )}
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
    );
}
