import type { ReactNode } from "react";

export type ReportTargetType =
    | "REVIEW"
    | "REVIEW_COMMENT"
    | "QUOTE"
    | "BOOK_LIST"
    | "READING_NOTE"
    | "PROFILE"
    | "BOOK"
    | "AUTHOR";

export type ReportReason =
    | "SPAM"
    | "HARASSMENT"
    | "SEXUAL"
    | "UNMARKED_SPOILER"
    | "WRONG_INFO"
    | "OTHER";

export type ReportStatus = "OPEN" | "HIDDEN" | "DISMISSED" | "RESOLVED";

export type ModerationSection = "OPEN" | "HIDDEN" | "CLOSED";

export type ModerationAction = "HIDE" | "DISMISS" | "RESOLVE";

export interface ModerationSummary {
    open: number;
    hidden: number;
    closed: number;
    openByType: { targetType: ReportTargetType; count: number }[];
    oldestOpenAt: string | null;
}

/** Une ligne de la file : un contenu et ses signalements de la section. */
export interface ModerationQueueItem {
    id: string;
    targetType: ReportTargetType;
    targetId: string;
    status: ReportStatus;
    isDeleted: boolean;
    content: string | null;
    hasSpoiler: boolean;
    owner: {
        id: string;
        userName: string;
        avatar: string | null;
        role: string;
    } | null;
    book: { id: string; title: string } | null;
    author: { id: string; firstname: string; lastname: string } | null;
    bookList: { id: string; name: string } | null;
    userBookId: string | null;
    reportCount: number;
    reasons: { reason: ReportReason; count: number }[];
    firstReportedAt: string;
    lastReportedAt: string;
    resolvedAt: string | null;
    details: string[];
    /** Null hors admin. */
    reporters:
        | {
              user: { id: string; userName: string } | null;
              reportedAt: string;
          }[]
        | null;
    moderatedAt: string | null;
    moderationReason: ReportReason | null;
    canModerate: boolean;
}

/** Ce que l'on signale : type, id, et la ligne de rappel du dialogue. */
export interface ReportTarget {
    targetType: ReportTargetType;
    targetId: string;
    /** « La critique de Lina sur Dune ». */
    summary: string;
}

/** Présentation du bouton « Signaler » selon sa place. */
export type ReportButtonVariant = "icon" | "framed" | "text";

export interface ReportButtonProps {
    target: ReportTarget;
    /** Auteur du contenu : le bouton n'apparaît pas sur son propre contenu. */
    ownerId: string | null | undefined;
    variant?: ReportButtonVariant;
    className?: string;
}

export interface ReportDialogProps {
    isOpen: boolean;
    onClose: () => void;
    target: ReportTarget;
}

/** Erreur connue d'un envoi, affichée dans le dialogue. */
export type ReportFailure = "conflict" | "tooMany" | "notFound";

export interface ModeratedNoteProps {
    targetType: ReportTargetType;
    targetId: string;
    reason: ReportReason;
    /** Auteur du contenu : l'équipe ne lève pas le masquage de son propre contenu. */
    ownerId: string | null | undefined;
    className?: string;
}

export interface ReasonChoiceProps {
    /** Nom du groupe de radios, unique dans la page. */
    name: string;
    legend: string;
    reasons: ReportReason[];
    value: ReportReason | null;
    onChange: (reason: ReportReason) => void;
    disabled?: boolean;
    /** Signalements par motif, affichés en regard (détail de l'équipe). */
    counts?: Partial<Record<ReportReason, number>>;
}

/** Décision en attente de confirmation. */
export type ModerationDecisionKind = "HIDE" | "DISMISS" | "RESOLVE" | "UNHIDE";

export interface PendingDecision {
    item: ModerationQueueItem;
    kind: ModerationDecisionKind;
    /** Motif du masquage (`HIDE`). */
    reason: ReportReason | null;
    /** Pseudo remplacé avec le masquage d'un profil. */
    resetUserName: boolean;
}

export interface ModerationDetailProps {
    item: ModerationQueueItem | null;
    onClose: () => void;
    onDecide: (decision: PendingDecision) => void;
}

export interface ModerationConfirmProps {
    pending: PendingDecision | null;
    busy: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}

export interface ModerationRowActionsProps {
    item: ModerationQueueItem;
    onOpen: (item: ModerationQueueItem) => void;
    onDecide: (decision: PendingDecision) => void;
}

export interface ModerationDashBlockProps {
    onOpenQueue: () => void;
}

export interface ModerationDetailSectionProps {
    title: string;
    children: ReactNode;
}

export interface ModerationItemProps {
    item: ModerationQueueItem;
}
