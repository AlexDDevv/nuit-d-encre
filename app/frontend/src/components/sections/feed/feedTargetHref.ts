import { bookPath, authorPath } from "@/lib/utils";
import { bookListPath } from "@/lib/bookList";
import { FeedEntry } from "@/types/types";

// Uniquement les actions dont le `targetId` est bien l'id d'une fiche.
// Exclus volontairement (sinon lien vers une fiche inexistante → 404) :
// - BOOK_ADDED_TO_LIBRARY / BOOK_FINISHED → targetId = id du UserBook, pas du livre
// - REVIEW_CREATED → targetId = id de la critique (et metadata utilise `bookTitle`)
const BOOK_TYPES = new Set([
    "BOOK_ADDED",
    "BOOK_IMPORTED",
    "BOOK_COMPLETED",
    "BOOK_RECOMMENDED",
]);
const AUTHOR_TYPES = new Set(["AUTHOR_ADDED", "AUTHOR_COMPLETED"]);

function parseMeta(metadata: string | null): {
    title?: string;
    bookId?: string;
    userBookId?: string;
    firstname?: string;
    lastname?: string;
    name?: string;
} {
    if (!metadata) return {};
    try {
        const parsed = JSON.parse(metadata);
        return typeof parsed === "object" && parsed !== null ? parsed : {};
    } catch {
        return {};
    }
}

export interface FeedTarget {
    /** `carnet` : le carnet de lecture de l'acteur, ouvert sur ce livre. */
    kind: "book" | "author" | "carnet" | "list";
    label: string;
    href: string;
}

/** Cible cliquable (livre/auteur) d'une entrée de fil, ou null si non exploitable. */
export function feedTarget(entry: FeedEntry): FeedTarget | null {
    if (!entry.targetId) return null;
    const m = parseMeta(entry.metadata);

    if (BOOK_TYPES.has(entry.type) && m.title) {
        return {
            kind: "book",
            label: m.title,
            href: bookPath({ id: entry.targetId, title: m.title }),
        };
    }
    // targetId est la séance : le carnet (puis, pour les actions antérieures
    // à `userBookId`, le livre) se lit dans les métadonnées.
    if (entry.type === "READING_NOTE_SHARED" && m.userBookId && m.title) {
        return {
            kind: "carnet",
            label: m.title,
            href: `/profil/${entry.actor.id}/carnet/${m.userBookId}`,
        };
    }
    // targetId est la citation : le livre se lit dans les métadonnées.
    if (entry.type === "QUOTE_SHARED") {
        return m.bookId && m.title
            ? {
                  kind: "book",
                  label: m.title,
                  href: `${bookPath({ id: m.bookId, title: m.title })}#citations`,
              }
            : null;
    }
    if (entry.type === "READING_NOTE_SHARED" && m.bookId && m.title) {
        return {
            kind: "book",
            label: m.title,
            href: bookPath({ id: m.bookId, title: m.title }),
        };
    }
    // targetId est la liste ; son nom, figé à l'annonce, ne sert qu'au slug.
    if (entry.type === "BOOK_LIST_SHARED" && m.name) {
        return {
            kind: "list",
            label: m.name,
            href: bookListPath({ id: entry.targetId, name: m.name }),
        };
    }
    if (AUTHOR_TYPES.has(entry.type)) {
        const full = [m.firstname, m.lastname].filter(Boolean).join(" ");
        if (full) {
            return {
                kind: "author",
                label: full,
                href: authorPath({
                    id: entry.targetId,
                    firstname: m.firstname,
                    lastname: m.lastname,
                }),
            };
        }
    }
    return null;
}
