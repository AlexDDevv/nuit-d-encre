import { LuFeather } from "react-icons/lu";
import BookCover from "@/components/sections/book/BookCover";
import { cn } from "@/lib/utils";
import { BookListPreviewProps } from "@/types/types";

/**
 * Tête de carte d'une liste : jusqu'à trois couvertures en éventail, la
 * première au centre et au premier plan ; une liste vide garde sa plume.
 */
export default function ListMosaic({ books }: BookListPreviewProps) {
    if (books.length === 0) {
        return (
            <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2">
                <LuFeather
                    size={18}
                    className="text-primary/60"
                    aria-hidden="true"
                />
                <span className="font-quote text-sm italic">
                    Liste encore vide
                </span>
            </div>
        );
    }
    // Ordre d'affichage : 2e à gauche, 1re au centre, 3e à droite.
    const [first, second, third] = books;
    const slots = [second, first, third].filter(Boolean);
    return (
        <div className="flex h-full items-center justify-center px-4">
            {slots.map((book) => {
                const isFront = book === first;
                return (
                    <BookCover
                        key={book.id}
                        coverUrl={book.coverUrl}
                        title={book.title}
                        author={`${book.author.firstname} ${book.author.lastname}`}
                        compact
                        className={cn(
                            "aspect-2/3 shadow-cover shrink-0 rounded-sm",
                            isFront
                                ? "z-10 w-2/5"
                                : "w-1/3 opacity-90 first:-mr-6 last:-ml-6",
                        )}
                    />
                );
            })}
        </div>
    );
}
