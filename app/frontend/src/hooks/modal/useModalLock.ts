import { useEffect, useRef } from "react";

/**
 * Tant que `active` est vrai : défilement de la page bloqué et Échap appelle
 * `onEscape`. Le style de défilement précédent est rendu à la fermeture.
 */
export function useModalLock(active: boolean, onEscape: () => void) {
    const onEscapeRef = useRef(onEscape);
    useEffect(() => {
        onEscapeRef.current = onEscape;
    });

    useEffect(() => {
        if (!active) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") onEscapeRef.current();
        };
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleEscape);
        };
    }, [active]);
}
