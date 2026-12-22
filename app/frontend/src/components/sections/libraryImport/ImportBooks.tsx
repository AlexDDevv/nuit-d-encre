import ListPager from "@/components/UI/ListPager";
import SectionHairline from "@/components/sections/shared/SectionHairline";
import { usePagedList } from "@/hooks/pagination/usePagedList";
import { IMPORT_PAGE_SIZE } from "@/lib/libraryImport";
import { ImportBooksProps } from "@/types/types";
import ImportBookList from "./ImportBookList";
import ImportBookTable from "./ImportBookTable";
import UndatedReadNote from "./UndatedReadNote";

/** Aperçu des livres du fichier, 20 par page. */
export default function ImportBooks({
    books,
    undatedRead,
    showRatings,
    asTable,
}: ImportBooksProps) {
    const { items, listRef, pager } = usePagedList(books, IMPORT_PAGE_SIZE);
    const View = asTable ? ImportBookTable : ImportBookList;

    return (
        <section
            ref={listRef}
            className="flex min-w-0 flex-1 scroll-mt-6 flex-col gap-3"
        >
            <SectionHairline as="h2" label="Dans votre fichier" />
            {!asTable && <UndatedReadNote count={undatedRead} />}
            <View books={items} showRatings={showRatings} />
            <ListPager {...pager} />
        </section>
    );
}
