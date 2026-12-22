import { useEffect, useRef } from "react";
import StateNote from "@/components/UI/StateNote";
import { FileRefusalNoteProps } from "@/types/types";
import { refusalCopy } from "./importCopy";

/** Fichier refusé : le focus vient sur l'explication, au-dessus du bouton. */
export default function FileRefusalNote({ refusal }: FileRefusalNoteProps) {
    const noteRef = useRef<HTMLDivElement>(null);
    useEffect(() => noteRef.current?.focus(), [refusal]);
    const { title, lead } = refusalCopy(refusal);

    return (
        <StateNote
            ref={noteRef}
            role="alert"
            tone={refusal.reason === "empty" ? "warning" : "error"}
            title={title}
        >
            {lead}
        </StateNote>
    );
}
