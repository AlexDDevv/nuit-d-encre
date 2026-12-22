import { foldText } from "../../utils/fold-text";
import { FALLBACK_CATEGORY_NAME } from "./imported-book";

interface NamedCategory {
    id: string;
    name: string;
}

interface Genre {
    /** Étiquettes des catalogues (anglais, français), comparées sans accents. */
    subject: RegExp;
    /** Noms de catégorie possibles, au singulier, du plus au moins précis. */
    names: string[];
}

const GENRES: Genre[] = [
    {
        subject: /\bscience[- ]fiction\b/,
        names: ["science fiction", "sf", "anticipation"],
    },
    { subject: /\bfantasy\b/, names: ["fantasy"] },
    {
        subject: /\b(horror|occult|supernatural|ghost stories|fantastique)\b/,
        names: ["fantastique", "horreur", "epouvante"],
    },
    {
        subject:
            /\b(detective|mystery|thrillers?|suspense|crime fiction|romans? policiers?)\b/,
        names: ["policier", "roman policier", "polar", "thriller"],
    },
    { subject: /\b(poetry|poems|poesie)\b/, names: ["poesie"] },
    { subject: /\b(drama|theatre)\b/, names: ["theatre"] },
    {
        subject: /\b(comics?|graphic novels?|manga|bandes? dessinees?)\b/,
        names: ["bande dessinee", "bd", "manga", "comic"],
    },
    {
        subject:
            /\b(juvenile (fiction|literature)|children's (fiction|stories)|pour la jeunesse)\b/,
        names: ["jeunesse", "litterature jeunesse"],
    },
    { subject: /\b(love stories|romance)\b/, names: ["romance"] },
    {
        subject: /\b(autobiography|biography|memoirs?|biographies)\b/,
        names: ["biographie", "autobiographie", "memoire"],
    },
    {
        subject: /^(history|world history|histoire|civilization, history)$/,
        names: ["histoire"],
    },
    { subject: /\b(essays?|essais?|non-?fiction)\b/, names: ["essai"] },
];

/**
 * Fiction sans genre plus précis. « Fiction » seul n'en fait pas partie : les
 * catalogues le donnent aussi aux romans policiers ou de science-fiction.
 */
const GENERAL_FICTION: Genre = {
    subject:
        /^(fiction, general|general fiction|literary fiction|romans?|romans, nouvelles)$/,
    names: ["roman", "roman contemporain", "litterature"],
};

/** Livres sur un genre, et non de ce genre. */
const ABOUT_A_GENRE =
    /\b(criticism|critique|in literature|in art|in fiction|authorship|bibliography|dictionaries)\b/;

/** Le genre retenu a au moins deux fois plus d'étiquettes que le suivant. */
const DOMINANCE = 2;

/** « Science-Fiction », « Poésies », « Policier & Thriller » → noms comparables. */
function categoryKeys(name: string): string[] {
    return foldText(name)
        .split(/[,/&]| et /)
        .map((part) =>
            part.replace(/-/g, " ").trim().replace(/s\b/g, "").trim(),
        );
}

function dominantGenre(subjects: string[]): Genre | null {
    const labels = [...new Set(subjects.map(foldText))].filter(
        (label) => !ABOUT_A_GENRE.test(label),
    );
    const count = (genre: Genre) =>
        labels.filter((label) => genre.subject.test(label)).length;

    const [first, second] = GENRES.map((genre) => ({
        genre,
        count: count(genre),
    })).sort((a, b) => b.count - a.count);

    if (first.count === 0)
        return count(GENERAL_FICTION) > 0 ? GENERAL_FICTION : null;
    return first.count >= second.count * DOMINANCE ? first.genre : null;
}

/**
 * Catégorie d'un livre importé, déduite des étiquettes des catalogues et prise
 * parmi les catégories existantes. `null` au moindre doute (aucun genre reconnu,
 * deux genres proches, catégorie du genre absente) : le livre reste alors en
 * « Autre » et sa fiche à compléter, ce qui vaut mieux qu'un mauvais classement
 * que personne ne verrait.
 */
export function guessCategory<T extends NamedCategory>(
    subjects: string[],
    categories: T[],
): T | null {
    const genre = dominantGenre(subjects);
    if (!genre) return null;

    const candidates = categories.filter(
        (category) => category.name !== FALLBACK_CATEGORY_NAME,
    );
    for (const name of genre.names) {
        const match = candidates.find((category) =>
            categoryKeys(category.name).includes(name),
        );
        if (match) return match;
    }
    return null;
}
