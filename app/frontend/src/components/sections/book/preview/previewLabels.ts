const SOURCE_LABELS: Record<string, { label: string; short: string }> = {
    open_library: { label: "Open Library", short: "OPEN LIBRARY" },
    google_books: { label: "Google Books", short: "GOOGLE BOOKS" },
};

const LANG_LABELS: Record<string, string> = {
    fr: "Français",
    en: "Anglais",
    es: "Espagnol",
    de: "Allemand",
    it: "Italien",
    pt: "Portugais",
    nl: "Néerlandais",
    ru: "Russe",
    ja: "Japonais",
    zh: "Chinois",
    ar: "Arabe",
};

/** Catalogues d'où vient la fiche : les deux quand ils ont été fusionnés. */
export const sourceInfo = (sources?: string[] | null) => {
    const known = (sources ?? []).flatMap((name) => SOURCE_LABELS[name] ?? []);
    if (known.length === 0)
        return { label: "Source externe", short: "EXTERNE" };
    if (known.length === 1) return known[0];
    return {
        label: known.map(({ label }) => label).join(" et "),
        short: `${known.length} CATALOGUES`,
    };
};

export const langLabel = (lang?: string) =>
    lang ? (LANG_LABELS[lang.toLowerCase()] ?? lang.toUpperCase()) : null;
