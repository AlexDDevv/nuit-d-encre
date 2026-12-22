import { NoticeRow } from "@/components/sections/shared/Notice";
import { formatNumber } from "@/lib/format";
import { ImportFiguresProps } from "@/types/types";

/** Où en sont les livres du fichier, un chiffre par ligne. */
export default function ImportFigures({
    progress,
    showPending = false,
}: ImportFiguresProps) {
    const rows: [string, number][] = [
        ["Rangés dans vos rayons", progress.added],
        ["Déjà dans vos rayons, inchangés", progress.alreadyThere],
        ["Introuvables", progress.notFound],
    ];
    if (showPending) rows.push(["Encore cherchés", progress.pending]);

    return (
        <dl>
            {rows.map(([label, value]) => (
                <NoticeRow
                    key={label}
                    label={label}
                    value={formatNumber(value)}
                    tone="figure"
                />
            ))}
        </dl>
    );
}
