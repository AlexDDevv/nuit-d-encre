import type { MouseEvent } from "react";

/**
 * Lien d'ancre interne (« Lire la suite ») : défilement en douceur jusqu'à la
 * cible, instantané sous mouvement réduit. Le défilement global n'est plus
 * `smooth` en CSS : il faisait défiler la page pendant la transition
 * couverture → fiche (cf. lib/coverTransition).
 */
export function scrollToAnchor(event: MouseEvent<HTMLAnchorElement>) {
    const id = event.currentTarget.hash.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    event.preventDefault();
    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
    ).matches;
    target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
    });
}
