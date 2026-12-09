export type NotificationType =
    "NEW_FOLLOWER" | "REVIEW_COMMENT" | "REVIEW_HELPFUL" | "QUOTE_LIKED";

/** Abonné ou auteur d'un commentaire ; jamais un votant ni un likeur. */
export interface NotificationActor {
    id: string;
    userName: string;
    avatar: string | null;
}

/** Nommée ainsi pour ne pas masquer l'API `Notification` du navigateur. */
export interface ReaderNotification {
    id: string;
    type: NotificationType;
    occurredAt: string;
    isNew: boolean;
    actor: NotificationActor | null;
    actorCount: number;
    book: { id: string; title: string } | null;
    reviewId: string | null;
    quoteId: string | null;
    commentExcerpt: string | null;
    quoteExcerpt: string | null;
    quoteHasSpoiler: boolean;
}

export type NotificationVariant = "panel" | "page";

export interface NotificationRowProps {
    notification: ReaderNotification;
    variant: NotificationVariant;
}

export interface NotificationListProps {
    variant: NotificationVariant;
    items: ReaderNotification[];
    loading: boolean;
    error: unknown;
    onRetry: () => void;
}

export interface NotificationBellProps {
    /** `panel` : ouvre le panneau (sidebar) ; `link` : mène à la page (mobile). */
    mode: "panel" | "link";
    /** Sidebar repliée : bulle à droite. */
    collapsed?: boolean;
}

export interface NotificationPanelProps {
    /** Cloche qui a ouvert le panneau : ancre de position et cible du focus rendu. */
    anchor: HTMLElement;
    onClose: () => void;
}
