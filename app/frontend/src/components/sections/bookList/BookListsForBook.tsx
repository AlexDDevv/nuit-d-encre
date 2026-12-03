import SectionLead from "@/components/sections/book/detail/SectionLead";
import BookListMiniCard from "./BookListMiniCard";
import { useBookListsForBook } from "@/hooks/bookList/useBookLists";
import { BookListsForBookProps } from "@/types/types";

/**
 * Vitrine de la fiche livre : listes publiques d'au moins deux livres qui le
 * contiennent (six au plus). Absente tant qu'aucune n'existe.
 */
export default function BookListsForBook({ bookId }: BookListsForBookProps) {
    const { lists } = useBookListsForBook(bookId);
    if (lists.length === 0) return null;

    return (
        <section>
            <SectionLead
                kicker="Sélections des lecteurs"
                title="Dans les listes des lecteurs"
            />
            <div className="stagger-in grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {lists.map((list) => (
                    <BookListMiniCard key={list.id} list={list} />
                ))}
            </div>
        </section>
    );
}
