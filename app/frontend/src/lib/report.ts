import { bookListPath } from "@/lib/bookList";
import { authorFullName, authorPath, bookPath } from "@/lib/utils";
import type {
    ModerationQueueItem,
    ReportReason,
    ReportStatus,
    ReportTargetType,
} from "@/types/types";

/** Borne de `ReportContentInput.details` (back). */
export const REPORT_DETAILS_MAX_LENGTH = 500;

/** Ordre et libellés des motifs, comme `REPORT_REASONS` côté back. */
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
    SPAM: "Spam ou publicité",
    HARASSMENT: "Haine ou harcèlement",
    SEXUAL: "Contenu sexuel",
    UNMARKED_SPOILER: "Divulgâchage non signalé",
    WRONG_INFO: "Informations erronées",
    OTHER: "Autre",
};

const REPORT_REASONS = Object.keys(REPORT_REASON_LABELS) as ReportReason[];

export const CATALOG_TYPES: ReportTargetType[] = ["BOOK", "AUTHOR"];

/** Motif en minuscules, dans une phrase (« … : divulgâchage non signalé »). */
export const reasonInSentence = (reason: ReportReason) =>
    REPORT_REASON_LABELS[reason].toLowerCase();

/**
 * Motifs proposés pour un contenu, miroir de `isReasonAllowed` (back) :
 * « Informations erronées » pour une fiche seulement, le divulgâchage jamais
 * pour une fiche ni un profil.
 */
export function reasonsFor(type: ReportTargetType): ReportReason[] {
    const isCatalog = CATALOG_TYPES.includes(type);
    return REPORT_REASONS.filter((reason) => {
        if (reason === "WRONG_INFO") return isCatalog;
        if (reason === "UNMARKED_SPOILER") {
            return !isCatalog && type !== "PROFILE";
        }
        return true;
    });
}

/** « Autre » se précise : sans cela, l'équipe ne sait pas quoi juger. */
export const detailsRequired = (reason: ReportReason | null) =>
    reason === "OTHER";

/** Envoi possible : un motif, la précision exigée par « Autre », la borne. */
export function canSubmitReport(
    reason: ReportReason | null,
    details: string,
): boolean {
    if (!reason) return false;
    if (details.length > REPORT_DETAILS_MAX_LENGTH) return false;
    return !detailsRequired(reason) || details.trim().length > 0;
}

/** Admin ou modérateur : l'équipe qui traite les signalements. */
export const isStaff = (user: { role: string } | null | undefined) =>
    user?.role === "admin" || user?.role === "moderator";

/** Pseudo posé par la modération (`neutralUserName` du back). */
export function isResetUserName(user: {
    id: string;
    userName: string;
}): boolean {
    return user.userName === `Lecteur-${user.id.slice(0, 4)}`;
}

type Noun = { label: string; feminine: boolean };

/** Nom du contenu, pour les phrases (« cette critique », « il reste en ligne »). */
export const TARGET_NOUNS: Record<ReportTargetType, Noun> = {
    REVIEW: { label: "critique", feminine: true },
    REVIEW_COMMENT: { label: "commentaire", feminine: false },
    QUOTE: { label: "citation", feminine: true },
    BOOK_LIST: { label: "liste", feminine: true },
    READING_NOTE: { label: "note", feminine: true },
    PROFILE: { label: "profil", feminine: false },
    BOOK: { label: "fiche", feminine: true },
    AUTHOR: { label: "fiche", feminine: true },
};

/** « Signaler cette critique », « Signaler ce profil ». */
export function reportTitle(type: ReportTargetType): string {
    const { label, feminine } = TARGET_NOUNS[type];
    return `Signaler ${feminine ? "cette" : "ce"} ${label}`;
}

/** « une critique », « un commentaire ». */
export function withArticle(type: ReportTargetType): string {
    const { label, feminine } = TARGET_NOUNS[type];
    return `${feminine ? "une" : "un"} ${label}`;
}

/** Accord d'un participe : « masqué » / « masquée ». */
export const agree = (type: ReportTargetType, word: string) =>
    TARGET_NOUNS[type].feminine ? `${word}e` : word;

/** Issue d'un signalement, dite au signaleur. */
export function reportOutcomeSentence(
    type: ReportTargetType,
    outcome: ReportStatus,
): string {
    const pronoun = TARGET_NOUNS[type].feminine ? "elle" : "il";
    if (outcome === "HIDDEN")
        return `${pronoun} a été ${agree(type, "masqué")}`;
    if (outcome === "RESOLVED")
        return `${pronoun} a été ${agree(type, "corrigé")}`;
    return `${pronoun} reste en ligne`;
}

/** Type de contenu, en pastille dans la file de modération. */
export const TARGET_TYPE_LABELS: Record<ReportTargetType, string> = {
    REVIEW: "Critique",
    REVIEW_COMMENT: "Commentaire",
    QUOTE: "Citation",
    BOOK_LIST: "Liste",
    READING_NOTE: "Note de carnet",
    PROFILE: "Profil",
    BOOK: "Fiche livre",
    AUTHOR: "Fiche auteur",
};

type QueueTarget = Pick<
    ModerationQueueItem,
    | "targetType"
    | "targetId"
    | "isDeleted"
    | "owner"
    | "book"
    | "author"
    | "bookList"
    | "userBookId"
>;

/** Le contenu en contexte (fiche, liste, carnet, profil) ; null s'il a disparu. */
export function contextHref(item: QueueTarget): string | null {
    if (item.isDeleted) return null;
    switch (item.targetType) {
        case "REVIEW":
        case "REVIEW_COMMENT":
            return item.book ? `${bookPath(item.book)}#critiques` : null;
        case "QUOTE":
            return item.book ? `${bookPath(item.book)}#citations` : null;
        case "BOOK":
            return item.book ? bookPath(item.book) : null;
        case "AUTHOR":
            return item.author ? authorPath(item.author) : null;
        case "BOOK_LIST":
            return item.bookList ? bookListPath(item.bookList) : null;
        case "READING_NOTE":
            return item.owner && item.userBookId
                ? `/profil/${item.owner.id}/carnet/${item.userBookId}`
                : null;
        case "PROFILE":
            return `/profil/${item.targetId}`;
    }
}

/** Formulaire de correction d'une fiche signalée. */
export function editHref(item: QueueTarget): string | null {
    if (item.isDeleted) return null;
    if (item.targetType === "BOOK") return `/books/update/${item.targetId}`;
    if (item.targetType === "AUTHOR") return `/authors/update/${item.targetId}`;
    return null;
}

/** « la critique de Nora », pour nommer une ligne et ses actions. */
export function queueItemName(item: QueueTarget): string {
    const { label, feminine } = TARGET_NOUNS[item.targetType];
    const owner = item.owner?.userName ?? "Compte supprimé";
    if (item.targetType === "PROFILE") return `le profil de ${owner}`;
    if (item.targetType === "BOOK" && item.book) {
        return `la fiche ${item.book.title}`;
    }
    if (item.targetType === "AUTHOR" && item.author) {
        return `la fiche ${authorFullName(item.author)}`;
    }
    return `${feminine ? "la" : "le"} ${label} de ${owner}`;
}
