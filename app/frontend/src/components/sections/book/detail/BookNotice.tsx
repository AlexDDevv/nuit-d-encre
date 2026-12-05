import { Link } from "react-router-dom";
import { FaGlobe } from "react-icons/fa6";
import { BookNoticeProps } from "@/types/types";
import { langLabel } from "../preview/previewLabels";
import { formatLabelMap } from "@/lib/filterMaps";
import NoticePanel, {
    NoticeRow,
    Missing,
} from "@/components/sections/shared/Notice";

/**
 * « Informations complémentaires » - notice de catalogue en monospace (façon
 * page d'import). Affiche « manquant » en ambre pour les champs absents.
 */
export default function BookNotice({ book, wide = false }: BookNoticeProps) {
    const lang = langLabel(book.language);
    const format = book.format ? formatLabelMap[book.format] : null;

    return (
        <NoticePanel title="Informations complémentaires" wide={wide}>
            <NoticeRow
                label="Catégorie"
                value={
                    <Link
                        to={`/books?categoryId=${book.category.id}`}
                        aria-label={`Voir les livres de la catégorie ${book.category.name}`}
                        className="hover:text-primary underline-offset-4 transition-colors hover:underline"
                    >
                        {book.category.name}
                    </Link>
                }
            />
            <NoticeRow label="ISBN-13" value={book.isbn13 || <Missing />} />
            <NoticeRow
                label="Pages"
                value={book.pageCount ? book.pageCount : <Missing />}
            />
            <NoticeRow label="Parution" value={book.publishedYear} />
            <NoticeRow
                label="Langue"
                value={lang ?? <Missing />}
                icon={
                    <FaGlobe
                        size={12}
                        className="text-primary/55"
                        aria-hidden="true"
                    />
                }
            />
            <NoticeRow label="Éditeur" value={book.publisher || <Missing />} />
            <NoticeRow label="Format" value={format ?? <Missing />} last />
        </NoticePanel>
    );
}
