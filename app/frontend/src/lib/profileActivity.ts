import {
    ActivityKind,
    FeedEntry,
    UserAction,
    UserActionType,
} from "@/types/types";

export type ProfileStats = {
    added: number;
    finished: number;
    reviews: number;
    authors: number;
    recommendations: number;
};

type ActionMeta = {
    title?: string;
    year?: number;
    target?: number;
    firstname?: string;
    lastname?: string;
    days?: number;
    page?: number;
    text?: string;
    hasSpoiler?: boolean;
    name?: string;
    itemCount?: number;
    books?: { id: string; title: string }[];
};

const parseMeta = (metadata: string | null): ActionMeta => {
    if (!metadata) return {};
    try {
        const parsed = JSON.parse(metadata);
        return typeof parsed === "object" && parsed !== null ? parsed : {};
    } catch {
        return {};
    }
};

const bookTitle = (m: ActionMeta) =>
    m.title ? `« ${m.title} »` : "un ouvrage";

const authorName = (m: ActionMeta) => {
    const full = [m.firstname, m.lastname].filter(Boolean).join(" ").trim();
    return full || "un auteur";
};

/** Libellé + catégorie d'une action, pour le journal d'activité. */
export function describeAction(action: UserAction): {
    label: string;
    kind: ActivityKind;
} {
    const m = parseMeta(action.metadata);
    switch (action.type) {
        case "BOOK_ADDED":
            return { label: `A ajouté ${bookTitle(m)}`, kind: "added" };
        case "BOOK_ADDED_TO_LIBRARY":
            return {
                label: `A ajouté ${bookTitle(m)} à sa bibliothèque`,
                kind: "added",
            };
        case "BOOK_IMPORTED":
            return { label: `A importé ${bookTitle(m)}`, kind: "added" };
        case "BOOK_FINISHED":
            return { label: `A terminé ${bookTitle(m)}`, kind: "finished" };
        case "BOOK_COMPLETED":
            return {
                label: `A complété la fiche de ${bookTitle(m)}`,
                kind: "complete",
            };
        case "REVIEW_CREATED":
            return {
                label: `A écrit une critique de ${bookTitle(m)}`,
                kind: "review",
            };
        case "DETAILED_REVIEW_BONUS":
            return {
                label: "A rédigé une critique détaillée",
                kind: "review",
            };
        case "REVIEW_VOTED_HELPFUL":
            return { label: "A jugé une critique utile", kind: "reco" };
        case "BOOK_RECOMMENDED":
            return { label: `A recommandé ${bookTitle(m)}`, kind: "reco" };
        case "AUTHOR_ADDED":
            return {
                label: `A ajouté l'auteur ${authorName(m)}`,
                kind: "author",
            };
        case "AUTHOR_COMPLETED":
            return {
                label: `A complété la fiche de ${authorName(m)}`,
                kind: "complete",
            };
        case "READING_GOAL_REACHED": {
            const year = m.year ? ` ${m.year}` : "";
            const target = m.target
                ? ` : ${m.target} livre${m.target > 1 ? "s" : ""}`
                : "";
            return {
                label: `A atteint son défi de lecture${year}${target}`,
                kind: "finished",
            };
        }
        case "READING_STREAK": {
            const days = m.days
                ? ` de ${m.days} jour${m.days > 1 ? "s" : ""}`
                : "";
            return {
                label: `A tenu une série de lecture${days}`,
                kind: "finished",
            };
        }
        case "READING_NOTE_SHARED": {
            const page = m.page ? ` (page ${m.page})` : "";
            return {
                label: `A partagé une note sur ${bookTitle(m)}${page}`,
                kind: "review",
            };
        }
        case "QUOTE_SHARED": {
            const page = m.page ? ` (page ${m.page})` : "";
            return {
                label: `A relevé une citation de ${bookTitle(m)}${page}`,
                kind: "review",
            };
        }
        case "BOOK_LIST_SHARED":
            return {
                label: m.name
                    ? `A partagé la liste « ${m.name} »`
                    : "A partagé une liste",
                kind: "added",
            };
        case "BOOK_LIST_PUBLISHED":
            return { label: "A publié sa première liste", kind: "added" };
        default:
            return { label: "A gagné de l'expérience", kind: "added" };
    }
}

/** Texte d'une action `QUOTE_SHARED` (public), null sinon. */
export function quoteOf(
    entry: Pick<FeedEntry, "type" | "metadata">,
): { text: string; hasSpoiler: boolean } | null {
    if (entry.type !== "QUOTE_SHARED") return null;
    const m = parseMeta(entry.metadata);
    return m.text ? { text: m.text, hasSpoiler: !!m.hasSpoiler } : null;
}

/**
 * Livres cités par une action `BOOK_LIST_SHARED` (les trois premiers) et
 * nombre de ceux qu'elle ne cite pas, null pour une autre action.
 */
export function listShareOf(
    entry: Pick<FeedEntry, "type" | "metadata">,
): { itemCount: number; titles: string[]; others: number } | null {
    if (entry.type !== "BOOK_LIST_SHARED") return null;
    const m = parseMeta(entry.metadata);
    const titles = (m.books ?? []).map((book) => book.title);
    const itemCount = m.itemCount ?? titles.length;
    return {
        itemCount,
        titles,
        others: Math.max(0, itemCount - titles.length),
    };
}

/** Jours de la série d'une action `READING_STREAK`, null sinon. */
export function streakDaysOf(
    entry: Pick<FeedEntry, "type" | "metadata">,
): number | null {
    if (entry.type !== "READING_STREAK") return null;
    return parseMeta(entry.metadata).days ?? null;
}

/**
 * Libellé + catégorie d'une entrée de fil (qui ne porte pas d'XP) : réutilise
 * `describeAction` pour garantir des textes identiques au journal de profil.
 */
export function describeFeedEntry(
    entry: Pick<FeedEntry, "type" | "metadata">,
): { label: string; kind: ActivityKind } {
    return describeAction({
        type: entry.type,
        xp: 0,
        createdAt: "",
        metadata: entry.metadata,
    });
}

const COUNTERS: Partial<Record<UserActionType, keyof ProfileStats>> = {
    BOOK_ADDED: "added",
    BOOK_FINISHED: "finished",
    REVIEW_CREATED: "reviews",
    AUTHOR_ADDED: "authors",
    BOOK_RECOMMENDED: "recommendations",
};

/** Agrège les statistiques affichées à partir du journal d'actions. */
export function computeStats(actions: UserAction[]): ProfileStats {
    const stats: ProfileStats = {
        added: 0,
        finished: 0,
        reviews: 0,
        authors: 0,
        recommendations: 0,
    };
    for (const action of actions) {
        const key = COUNTERS[action.type];
        if (key) stats[key] += 1;
    }
    return stats;
}

const DIVISIONS: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.34524, "week"],
    [12, "month"],
    [Number.POSITIVE_INFINITY, "year"],
];

const rtf = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });

/** « il y a 2 jours », « il y a 1 semaine »… à partir d'une date ISO. */
export function formatRelativeDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    let duration = (date.getTime() - Date.now()) / 1000;
    for (const [amount, unit] of DIVISIONS) {
        if (Math.abs(duration) < amount) {
            return rtf.format(Math.round(duration), unit);
        }
        duration /= amount;
    }
    return "";
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Tranche temporelle d'une date ISO — repère de section posé sur le filet du fil. */
export function timeBucket(iso: string): { key: string; label: string } {
    const age = Date.now() - new Date(iso).getTime();
    if (age < DAY_MS) return { key: "today", label: "Aujourd'hui" };
    if (age < 2 * DAY_MS) return { key: "yesterday", label: "Hier" };
    if (age < 7 * DAY_MS) return { key: "week", label: "Cette semaine" };
    return { key: "earlier", label: "Plus tôt" };
}

/** Trie les actions de la plus récente à la plus ancienne. */
export function sortByRecent(actions: UserAction[]): UserAction[] {
    return [...actions].sort(
        (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}
