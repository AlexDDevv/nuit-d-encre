import { RefObject, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Nouvelle page (chemin, pas simples paramètres de filtre) : le focus passe au
 * contenu principal, comme lors d'un vrai chargement. Sans cela, il reste sur
 * le lien cliqué dans la barre latérale et un lecteur d'écran n'annonce rien.
 * Un champ de la page qui a déjà pris le focus le garde. Composant frère de
 * `<main>` qui ne rend rien : le layout racine ne se rend pas à chaque URL.
 */
export function FocusMainOnNavigate({
    mainRef,
}: {
    mainRef: RefObject<HTMLElement | null>;
}) {
    const { pathname } = useLocation();
    const firstRender = useRef(true);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const main = mainRef.current;
        if (main && !main.contains(document.activeElement)) {
            main.focus({ preventScroll: true });
        }
    }, [pathname, mainRef]);

    return null;
}
