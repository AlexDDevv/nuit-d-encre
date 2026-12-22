import { RefObject, useEffect, useState } from "react";

const hasFiles = (event: DragEvent) =>
    event.dataTransfer?.types.includes("Files") ?? false;

/**
 * Dépôt d'un fichier sur `zoneRef` ; renvoie vrai quand un fichier la survole.
 * Déposé à côté, le fichier est ignoré : le navigateur l'ouvrirait à la place
 * de la page.
 */
export function useFileDrop(
    zoneRef: RefObject<HTMLElement | null>,
    onFile: (file: File) => void,
): boolean {
    const [isOver, setIsOver] = useState(false);

    useEffect(() => {
        const isInZone = (event: DragEvent) =>
            event.target instanceof Node &&
            !!zoneRef.current?.contains(event.target);
        const onDragOver = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            setIsOver(isInZone(event));
        };
        const onDragLeave = (event: DragEvent) => {
            // Sans cible suivante, le fichier a quitté la fenêtre.
            if (!event.relatedTarget) setIsOver(false);
        };
        const onDrop = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            setIsOver(false);
            const file = event.dataTransfer?.files[0];
            if (file && isInZone(event)) onFile(file);
        };
        window.addEventListener("dragover", onDragOver);
        window.addEventListener("dragleave", onDragLeave);
        window.addEventListener("drop", onDrop);
        return () => {
            window.removeEventListener("dragover", onDragOver);
            window.removeEventListener("dragleave", onDragLeave);
            window.removeEventListener("drop", onDrop);
        };
    }, [zoneRef, onFile]);

    return isOver;
}
