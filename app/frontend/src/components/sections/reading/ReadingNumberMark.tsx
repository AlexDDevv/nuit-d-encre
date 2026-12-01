import { LuRotateCcw } from "react-icons/lu";
import { readingLabel } from "@/lib/readingSession";
import { ReadingNumberMarkProps } from "@/types/types";

/** Mention « Relecture » (ou « 3e lecture »…) ; rien pour une première lecture. */
export default function ReadingNumberMark({
    readingNumber = 1,
}: ReadingNumberMarkProps) {
    if (readingNumber <= 1) return null;
    return (
        <span className="font-quote text-gold-muted inline-flex items-center gap-1 text-xs italic">
            <LuRotateCcw size={11} aria-hidden="true" />
            {readingLabel(readingNumber)}
        </span>
    );
}
