/**
 * Coque commune aux cartes cliquables du catalogue (livre, auteur).
 * Bordure discrète qui s'illumine en doré au survol, léger scale, ombre portée
 * et anneau de focus visible doré - fidèle au langage visuel « Nuit d'Encre ».
 * Sur écran tactile, sans survol, la même signature passe à l'appui : la carte
 * s'enfonce et sa bordure dore le temps du toucher (`pressFeedback`).
 *
 * Chaque carte compose cette base avec sa mise en page propre via `cn()`.
 */
export const pressFeedback =
    "[-webkit-tap-highlight-color:transparent] touch:active:border-primary/70 touch:active:duration-100 touch:motion-safe:active:scale-[0.97]";

export const interactiveCardShell =
    "group bg-card border-border focus-visible:ring-ring focus-visible:ring-offset-background relative cursor-pointer overflow-hidden rounded-xl border-2 transition-all duration-200 ease-out hover:scale-[1.03] hover:border-primary/55 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 " +
    pressFeedback;
