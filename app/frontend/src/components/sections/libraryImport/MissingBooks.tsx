import { LuSearch } from "react-icons/lu";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import Button from "@/components/UI/Button";
import ListPager from "@/components/UI/ListPager";
import { Skeleton } from "@/components/UI/skeleton/Skeleton";
import SkeletonRegion from "@/components/UI/skeleton/SkeletonRegion";
import SectionHairline from "@/components/sections/shared/SectionHairline";
import { useMissingBooks } from "@/hooks/libraryImport/useMissingBooks";
import { usePagedList } from "@/hooks/pagination/usePagedList";
import { countOf } from "@/lib/format";
import { IMPORT_PAGE_SIZE } from "@/lib/libraryImport";
import { MissingBooksProps } from "@/types/types";
import ImportBookRow from "./ImportBookRow";

/** Livres qu'aucun catalogue ne connaît, à chercher autrement un par un. */
export default function MissingBooks({ count }: MissingBooksProps) {
    const { books, loading, error, refetch } = useMissingBooks();
    const { items, listRef, pager } = usePagedList(books, IMPORT_PAGE_SIZE);

    return (
        <section
            ref={listRef}
            className="flex min-w-0 scroll-mt-6 flex-col gap-3"
        >
            <SectionHairline
                as="h2"
                label={countOf(
                    count,
                    "livre introuvable",
                    "livres introuvables",
                )}
            />
            <p className="text-muted-foreground font-body text-pretty text-sm">
                {count > 1
                    ? "Open Library et Google Books ne les connaissent pas sous ce titre. Cherchez-les autrement, ou enregistrez-les vous-même."
                    : "Open Library et Google Books ne le connaissent pas sous ce titre. Cherchez-le autrement, ou enregistrez-le vous-même."}
            </p>
            {error && (
                <LoadErrorBanner
                    onRetry={() => void refetch()}
                    retryAriaLabel="Recharger les livres introuvables"
                >
                    La liste de ces livres n'a pas pu s'ouvrir.
                </LoadErrorBanner>
            )}
            {loading && books.length === 0 && (
                <SkeletonRegion
                    label="Chargement des livres introuvables"
                    className="flex flex-col gap-3"
                >
                    {Array.from({ length: Math.min(count, 5) }, (_, i) => (
                        <Skeleton key={i} className="h-12" />
                    ))}
                </SkeletonRegion>
            )}
            <ul>
                {items.map((book) => (
                    <ImportBookRow
                        key={book.id}
                        title={book.title}
                        author={book.author}
                        className="sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                        <Button
                            variant="link"
                            size="link"
                            className="shrink-0 self-start sm:self-auto"
                            to={`/books?search=${encodeURIComponent(book.title)}`}
                            ariaLabel={`Chercher ce livre : ${book.title}`}
                            leftIcon={<LuSearch size={14} aria-hidden="true" />}
                        >
                            Chercher ce livre
                        </Button>
                    </ImportBookRow>
                ))}
            </ul>
            <ListPager {...pager} />
        </section>
    );
}
