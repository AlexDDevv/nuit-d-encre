import { ReactNode } from "react";
import BookCover from "@/components/sections/book/BookCover";
import { authorFullName, cn } from "@/lib/utils";
import { YearBook } from "@/types/types";

/** Mise en page commune : colonne centrée verticalement, marges du cadre. */
export function SlideFrame({
    kicker,
    children,
    className,
}: {
    kicker?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex h-full flex-col justify-center gap-6 px-7 pb-14 pt-20 sm:px-10",
                className,
            )}
        >
            {kicker && (
                <p className="font-quote text-gold-muted text-xl italic leading-snug">
                    {kicker}
                </p>
            )}
            {children}
        </div>
    );
}

/** Le grand chiffre gravé, pièce maîtresse de chaque diapositive. */
export function BigFigure({
    value,
    label,
    className,
}: {
    value: number;
    label: ReactNode;
    className?: string;
}) {
    return (
        <div className={className}>
            <p className="font-quote digit-emboss text-[6.5rem] tabular-nums leading-[0.9] sm:text-[8rem]">
                {value.toLocaleString("fr-FR")}
            </p>
            <p className="font-quote text-foreground mt-2 text-2xl">{label}</p>
        </div>
    );
}

/** Couverture d'un livre du bilan, cadre et ombre de vitrine. */
export function SlideCover({
    book,
    className,
}: {
    book: YearBook;
    className?: string;
}) {
    return (
        <BookCover
            coverUrl={book.coverUrl}
            title={book.title}
            author={book.author ? authorFullName(book.author) : ""}
            className={cn(
                "shadow-cover aspect-2/3 relative overflow-hidden rounded-md",
                className,
            )}
        />
    );
}

/** Titre et auteur sous une couverture. */
export function BookCaption({
    book,
    className,
}: {
    book: YearBook;
    className?: string;
}) {
    return (
        <div className={className}>
            <p className="font-quote text-foreground text-2xl leading-tight">
                {book.title}
            </p>
            {book.author && (
                <p className="text-muted-foreground mt-1 text-sm">
                    {authorFullName(book.author)}
                </p>
            )}
        </div>
    );
}
