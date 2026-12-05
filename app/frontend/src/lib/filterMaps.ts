import { BookFormat, UserBookStatus } from "@/types/types";

/** Libellés de format, dans l'ordre du formulaire (`BOOK_FORMATS` du back). */
export const formatLabelMap: Record<BookFormat, string> = {
    hardcover: "Livre relié",
    paperback: "Livre broché",
    large: "Grand format",
    semi_pocket: "Semi-poche",
    pocket: "Livre de poche",
    ebook: "Numérique",
    audiobook: "Livre audio",
};

/** Libellés de format compacts, pour les métadonnées denses des cartes. */
export const formatShortLabelMap: Record<BookFormat, string> = {
    hardcover: "Relié",
    paperback: "Broché",
    large: "Grand format",
    semi_pocket: "Semi-poche",
    pocket: "Poche",
    ebook: "Numérique",
    audiobook: "Audio",
};

/** Libellé lisible des sources externes (chip de la carte d'import). */
export const sourceLabelMap: Record<string, string> = {
    open_library: "Open Library",
    google_books: "Google Books",
};

/** Renvoie le libellé d'une source externe, ou « Source externe » par défaut. */
export function getSourceLabel(source?: string): string {
    if (!source) return "Source externe";
    return sourceLabelMap[source] ?? source;
}

export const languageLabelMap: Record<string, string> = {
    fr: "Français",
    en: "Anglais",
    es: "Espagnol",
    de: "Allemand",
    it: "Italien",
};

export const languageLabelToCode = Object.fromEntries(
    Object.entries(languageLabelMap).map(([code, label]) => [label, code]),
);

export const statusLabelMap: Record<UserBookStatus, string> = {
    TO_READ: "À lire",
    READING: "En cours",
    READ: "Lu",
    PAUSED: "En pause",
    ABANDONED: "Abandonné",
};

/** Statut lu dans l'URL (`?status=`) : une valeur inconnue vaut « tous ». */
export function parseStatusParam(value: string | null): UserBookStatus | "" {
    return value && Object.prototype.hasOwnProperty.call(statusLabelMap, value)
        ? (value as UserBookStatus)
        : "";
}

/**
 * Décode un code de nationalité (ISO 2 lettres, ex. « fr ») en libellé pays
 * affichable sur les cartes auteur. Repli : le code en majuscules.
 */
export const countryLabelMap: Record<string, string> = {
    fr: "France",
    en: "Royaume-Uni",
    us: "États-Unis",
    es: "Espagne",
    de: "Allemagne",
    it: "Italie",
    pt: "Portugal",
    br: "Brésil",
    ru: "Russie",
    jp: "Japon",
    cn: "Chine",
    be: "Belgique",
    ch: "Suisse",
    ca: "Canada",
    ie: "Irlande",
    nl: "Pays-Bas",
    se: "Suède",
    no: "Norvège",
    dk: "Danemark",
    gr: "Grèce",
    pl: "Pologne",
    at: "Autriche",
    ar: "Argentine",
    co: "Colombie",
    mx: "Mexique",
    cl: "Chili",
};

/**
 * Renvoie le libellé pays pour un code de nationalité, ou le code en majuscules
 * si inconnu (chaîne vide si non renseigné).
 */
export function getCountryLabel(nationality?: string): string {
    if (!nationality) return "";
    return (
        countryLabelMap[nationality.toLowerCase()] ?? nationality.toUpperCase()
    );
}
