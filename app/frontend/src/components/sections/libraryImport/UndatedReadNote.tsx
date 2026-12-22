import { UndatedReadNoteProps } from "@/types/types";
import { countOf } from "@/lib/format";

/** Livres lus sans date : ils ne compteront pas dans le défi. */
export default function UndatedReadNote({ count }: UndatedReadNoteProps) {
    if (count === 0) return null;
    return (
        <p className="text-muted-foreground font-body text-pretty text-sm">
            {countOf(count, "livre lu n'a", "livres lus n'ont")} pas de date
            dans votre fichier.{" "}
            {count > 1
                ? "Ils resteront sans date et ne compteront"
                : "Il restera sans date et ne comptera"}{" "}
            pas dans votre défi de l'année.
        </p>
    );
}
