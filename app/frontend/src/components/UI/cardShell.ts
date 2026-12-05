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

const cardBase =
    "group bg-card border-border relative cursor-pointer overflow-hidden rounded-xl border-2 transition-all duration-200 ease-out hover:scale-[1.03] hover:border-primary/55 hover:shadow-lift " +
    pressFeedback;

/** Carte qui est elle-même le lien ou le bouton. */
export const interactiveCardShell =
    cardBase +
    " focus-visible:ring-ring focus-visible:ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

/**
 * Carte dont la navigation passe par un lien étendu (`stretchedLink`), pour y
 * loger d'autres liens (l'auteur d'une carte livre) sans imbriquer de liens.
 * L'anneau de focus suit celui du lien.
 *
 * Le pseudo-élément du lien se cale sur l'ancêtre positionné le plus proche :
 * le contenu reste donc dans le flux (calé en bas par la colonne flex), jamais
 * dans un bloc `absolute`, qui réduirait la zone cliquable à ce bloc. Les fonds
 * (couverture, voile) passent dessous avec `cardLayer`.
 */
export const linkedCardShell =
    cardBase +
    " isolate flex flex-col justify-end has-[.card-link:focus-visible]:ring-ring has-[.card-link:focus-visible]:ring-offset-background has-[.card-link:focus-visible]:ring-2 has-[.card-link:focus-visible]:ring-offset-2";

/** Fond d'une `linkedCardShell` (couverture, voile) : plein cadre, sous le contenu. */
export const cardLayer = "absolute inset-0 -z-10";

/**
 * Lien principal d'une `linkedCardShell` : son pseudo-élément couvre toute la
 * carte. Un autre lien de la carte passe au-dessus avec `relative z-10`.
 */
export const stretchedLink =
    "card-link after:absolute after:inset-0 after:content-[''] focus-visible:outline-none";

/** Clic ordinaire (ni Ctrl, ni Cmd, ni Maj, ni bouton du milieu) : la page peut le prendre en charge. */
export const isPlainClick = (e: React.MouseEvent) =>
    e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
