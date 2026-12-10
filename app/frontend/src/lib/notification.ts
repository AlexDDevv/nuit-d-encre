import { bookListPath } from "@/lib/bookList";
import { bookPath } from "@/lib/utils";
import { ReaderNotification } from "@/types/types";

/** Section de la fiche livre où se lit le contenu (aucune : la fiche elle-même). */
function bookAnchor(n: ReaderNotification): string {
    if (n.type === "QUOTE_LIKED" || n.targetType === "QUOTE") {
        return "#citations";
    }
    if (n.targetType === "READING_NOTE" || n.targetType === "BOOK") return "";
    return "#critiques";
}

/**
 * Cible d'une notification : profil de l'abonné, section du livre, liste ou
 * profil masqués.
 */
export function notificationHref(n: ReaderNotification): string {
    if (n.bookListId && n.bookListName) {
        return bookListPath({ id: n.bookListId, name: n.bookListName });
    }
    if (n.type === "CONTENT_HIDDEN" && n.targetType === "PROFILE") {
        return "/profil";
    }
    if (n.type === "NEW_FOLLOWER" || !n.book) {
        return n.actor ? `/profil/${n.actor.id}` : "/notifications";
    }
    return `${bookPath(n.book)}${bookAnchor(n)}`;
}

/**
 * Date de la notification la plus récente affichée : c'est elle que reçoit
 * `markNotificationsSeen`, pour que tout ce qui est arrivé après reste nouveau.
 */
export function latestOccurredAt(items: ReaderNotification[]): string | null {
    let latest: string | null = null;
    for (const item of items) {
        if (
            latest === null ||
            Date.parse(item.occurredAt) > Date.parse(latest)
        ) {
            latest = item.occurredAt;
        }
    }
    return latest;
}

/**
 * Fusion des pages du cache : la page reçue prend sa place à `offset`, et un
 * élément déjà présent (groupe remonté en tête entre deux pages) n'est gardé
 * qu'une fois, à sa première position. Une première page (offset 0) remplace
 * toute la liste.
 */
export function mergeNotificationPages<T>(
    existing: readonly T[] | undefined,
    incoming: readonly T[],
    offset: number,
    idOf: (item: T) => string,
): T[] {
    if (offset === 0) return [...incoming];
    const before = (existing ?? []).slice(0, offset);
    const after = (existing ?? []).slice(offset + incoming.length);
    const seen = new Set<string>();
    return [...before, ...incoming, ...after].filter((item) => {
        const id = idOf(item);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
    });
}

/** Texte de la pastille de la cloche : rien à zéro, « 9+ » au-delà de 9. */
export function badgeLabel(count: number): string | null {
    if (count <= 0) return null;
    return count > 9 ? "9+" : String(count);
}
