import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Défile jusqu'à la section quand l'URL porte son ancre (`#citations`,
 * `#critiques` : fil, profil, notifications). La section n'existe qu'après le
 * chargement de la fiche, le navigateur ne peut pas y défiler seul : on attend
 * `ready`, une fois par navigation.
 */
export function useScrollToHash<T extends HTMLElement>(
    id: string,
    ready: boolean,
) {
    const location = useLocation();
    const ref = useRef<T>(null);
    const scrolledFor = useRef<string | null>(null);
    useEffect(() => {
        if (location.hash !== `#${id}` || !ready) return;
        if (scrolledFor.current === location.key) return;
        scrolledFor.current = location.key;
        ref.current?.scrollIntoView({ block: "start" });
    }, [id, location.hash, location.key, ready]);
    return ref;
}
