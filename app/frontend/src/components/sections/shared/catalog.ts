/** Grille des cartes du catalogue (livres, auteurs), page et squelette. */
export const CATALOG_GRID =
    "grid w-full grid-cols-[repeat(auto-fit,14rem)] justify-center gap-10";

/** Grille responsive des couvertures (bibliothèque, résultats de recherche). */
export const COVER_GRID =
    "grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5";

/** Rayons en étagère : dos de livres en colonnes de 112 px. */
export const SHELF_GRID =
    "max-w-180 grid w-full auto-rows-min grid-cols-[repeat(auto-fill,7rem)] items-start justify-start gap-10";

/** Rayons en liste : une ligne par livre. */
export const LIST_STACK = "flex flex-col gap-3";

export const BOOKS_INTRO = {
    title: "Rechercher un livre",
    lead: "Fouillez d'abord la maison, puis le vaste monde, et faites entrer de nouveaux ouvrages dans votre bibliothèque.",
};

export const AUTHORS_INTRO = {
    title: "Rechercher un auteur",
    lead: "Derrière chaque ouvrage veille une plume. Partez à la rencontre de celles et ceux qui habitent la maison.",
};
