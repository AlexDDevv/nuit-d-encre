import { IconType } from "react-icons";
import {
    LuBookOpen,
    LuCircleCheck,
    LuClipboardCheck,
    LuFeather,
    LuFlame,
    LuNotebookPen,
    LuList,
    LuQuote,
    LuThumbsUp,
    LuUserPlus,
} from "react-icons/lu";
import { ActivityKind, UserActionType } from "@/types/types";

/**
 * Source unique de vérité catégorie → libellé + icône, partagée par le journal
 * de profil (ProfileActivity) et le fil d'activité (filtres, repères, entrées).
 */
export const CATEGORY_LABEL: Record<ActivityKind, string> = {
    added: "Ajout",
    finished: "Lecture terminée",
    review: "Critique",
    reco: "Recommandation",
    author: "Auteur",
    complete: "Fiche complétée",
};

export const CATEGORY_ICON: Record<ActivityKind, IconType> = {
    added: LuBookOpen,
    finished: LuCircleCheck,
    review: LuFeather,
    reco: LuThumbsUp,
    author: LuUserPlus,
    complete: LuClipboardCheck,
};

/** Ordre d'affichage des catégories dans les filtres. */
export const CATEGORY_ORDER: ActivityKind[] = [
    "added",
    "finished",
    "review",
    "reco",
    "author",
    "complete",
];

/**
 * Repère propre à certaines actions du fil, plus précis que leur catégorie :
 * la note partagée et la série de lecture (dorée, c'est une récompense).
 */
export const FEED_TYPE_TAG: Partial<
    Record<UserActionType, { label: string; icon: IconType; reward?: boolean }>
> = {
    READING_NOTE_SHARED: { label: "Note partagée", icon: LuNotebookPen },
    QUOTE_SHARED: { label: "Citation", icon: LuQuote },
    BOOK_LIST_SHARED: { label: "Liste", icon: LuList },
    READING_STREAK: { label: "Série de lecture", icon: LuFlame, reward: true },
};
