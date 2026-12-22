import { useState } from "react";
import { parseGoodreadsExport } from "@/lib/goodreadsCsv";
import { EXPORT_MAX_BYTES, fileRefusal } from "@/lib/libraryImport";
import { todayInputValue } from "@/lib/readingDate";
import { ImportDraft, ImportFileRefusal } from "@/types/types";

/** Texte du fichier, ou null s'il est illisible ou bien trop lourd. */
async function readText(file: File): Promise<string | null> {
    if (file.size > EXPORT_MAX_BYTES) return null;
    return file.text().catch(() => null);
}

/** Lit un export Goodreads dans le navigateur : rien n'est envoyé. */
export function useGoodreadsFile() {
    const [draft, setDraft] = useState<ImportDraft | null>(null);
    const [refusal, setRefusal] = useState<ImportFileRefusal | null>(null);
    const [isReading, setIsReading] = useState(false);

    const read = async (file: File) => {
        setIsReading(true);
        setRefusal(null);
        const text = await readText(file);
        const parsed =
            text === null
                ? null
                : parseGoodreadsExport(text, todayInputValue());
        const refused = fileRefusal(parsed);
        setRefusal(refused);
        if (parsed && !refused) setDraft({ ...parsed, fileName: file.name });
        setIsReading(false);
    };

    return { draft, refusal, isReading, read, clear: () => setDraft(null) };
}
