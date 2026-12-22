import { PreviewNoticeProps } from "@/types/types";
import NoticePanel, { NoticeRow } from "@/components/sections/shared/Notice";
import { Glyph } from "./Glyph";
import { langLabel, sourceInfo } from "./previewLabels";

export function PreviewNotice({ book, wide = false }: PreviewNoticeProps) {
    const { label: source } = sourceInfo(book.sources);
    const lang = langLabel(book.language);

    const rows = [
        {
            label: "Source",
            value: source,
            icon: (
                <Glyph name="external" size={12} className="text-primary/55" />
            ),
        },
        book.isbn13 && { label: "ISBN", value: book.isbn13 },
        book.year && { label: "Première parution", value: book.year },
        book.publisher && { label: "Éditeur", value: book.publisher },
        lang && {
            label: "Langue d'origine",
            value: lang,
            icon: <Glyph name="globe" size={12} className="text-primary/55" />,
        },
        book.pageCount && { label: "Pages", value: book.pageCount },
    ].filter((row) => !!row);

    return (
        <NoticePanel title="La notice - telle qu'on l'a trouvée" wide={wide}>
            {rows.map((row, i) => (
                <NoticeRow
                    key={row.label}
                    label={row.label}
                    value={row.value}
                    icon={row.icon}
                    last={i === rows.length - 1}
                />
            ))}
        </NoticePanel>
    );
}
