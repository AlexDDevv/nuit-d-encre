import { authorFullName } from "@/lib/utils";
import BookCover from "@/components/sections/book/BookCover";
import { BookListPreviewProps } from "@/types/types";

/** Vignettes empilées des premiers livres d'une liste (lignes, mini-cartes). */
export default function ListCoverStack({ books }: BookListPreviewProps) {
    return (
        <span aria-hidden="true" className="flex w-20 shrink-0 -space-x-6">
            {books.length === 0 ? (
                <span className="aspect-2/3 border-border bg-sunken/60 w-10 rounded-sm border" />
            ) : (
                books.map((book, index) => (
                    <BookCover
                        key={book.id}
                        coverUrl={book.coverUrl}
                        title={book.title}
                        author={authorFullName(book.author)}
                        compact
                        className="aspect-2/3 shadow-cover border-background w-10 rounded-sm border"
                        imgClassName={index > 0 ? "opacity-90" : undefined}
                    />
                ))
            )}
        </span>
    );
}
