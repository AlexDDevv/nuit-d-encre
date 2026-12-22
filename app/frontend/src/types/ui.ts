import { ComponentPropsWithRef, CSSProperties, ReactNode, Ref } from "react";
import { IconType } from "react-icons";

import { BookReviewComment } from "./book-review";

export type TypeSelectOptions = {
    value: string;
    label: string;
};

export type PaginationProps = {
    currentPage: number;
    totalCount: number;
    perPage: number;
    onPageChange: (page: number) => void;
    className?: string;
};

/* ──────────────────────────── Navigation ──────────────────────────── */

/** Page de la navigation, commune à la sidebar et à la navigation mobile. */
export interface NavItem {
    href: string;
    label: string;
    icon: IconType;
    ariaLabel: string;
    /** Libellé court d'un onglet mobile (sinon `label`). */
    shortLabel?: string;
    /** Sous-titre d'une ligne du panneau « Plus » mobile. */
    hint?: string;
}

export interface SidebarHeaderProps {
    collapsed: boolean;
    onToggle: () => void;
}

export interface MobileMorePanelProps {
    id: string;
    ref: Ref<HTMLDivElement>;
}

export interface SidebarNavProps {
    collapsed: boolean;
}

export interface SidebarFooterProps {
    collapsed: boolean;
    isAuthenticated: boolean;
}

export interface ScrimProps {
    visible: boolean;
    onClose: () => void;
}

export interface LogoProps {
    to: string;
    /** Marque réduite (en-tête mobile). */
    compact?: boolean;
}

export interface SocialLink {
    icon: IconType;
    url: string;
    label: string;
    /** Displayed handle (e.g. "@Sport_DevWeb") - used by the Contact page. */
    handle?: string;
}

export interface UserLinkProps {
    id?: string | null;
    userName: string;
    avatar?: string | null;
    size?: "sm" | "md";
    className?: string;
}

export interface FollowButtonProps {
    targetId: string;
    isFollowedByMe: boolean;
}

export interface FollowListModalProps {
    userId: string;
    userName: string;
    isOwner: boolean;
    mode: "followers" | "following";
    onClose: () => void;
}

export interface FavoriteBookPickerProps {
    rank: 1 | 2 | 3;
    userId: string;
    onClose: () => void;
}

export interface UseModalTransitionOptions {
    /** Absent pour une modale montée conditionnellement (toujours ouverte). */
    isOpen?: boolean;
    onClose: () => void;
}

export interface ModalCloseButtonProps {
    onClick: () => void;
    disabled?: boolean;
    className?: string;
}

/* ──────────────────────────── Primitives UI génériques ──────────────────────────── */

export interface SegmentedOption<T extends string> {
    value: T;
    label: string;
    icon?: IconType;
    disabled?: boolean;
    tooltip?: string;
}

export interface SegmentedTabsProps<T extends string> {
    options: SegmentedOption<T>[];
    value: T;
    onChange: (value: T) => void;
    ariaLabel: string;
    /** Onglets à largeur égale (sinon dimensionnés au contenu). */
    fullWidth?: boolean;
    /** Défile en largeur, avec fondu, quand les onglets ne tiennent pas. */
    scrollable?: boolean;
    className?: string;
}

export interface ChipOption<T extends string> {
    value: T;
    label: string;
    icon?: IconType;
}

export interface FilterChipsProps<T extends string> {
    options: ChipOption<T>[];
    value: T;
    onChange: (value: T) => void;
    ariaLabel: string;
    className?: string;
}

export interface LevelBadgeProps {
    level: number;
    className?: string;
}

export interface ReviewCommentsProps {
    reviewId: string;
    reviewAuthorId?: string | null;
    comments: BookReviewComment[];
    commentCount: number;
}

export interface ReviewThreadToggleProps {
    count: number;
    open: boolean;
    onToggle: () => void;
}

export interface ReviewCommentItemProps {
    comment: BookReviewComment;
    isReviewAuthor: boolean;
    canDelete: boolean;
    isDeleting: boolean;
    disabled: boolean;
    onDelete: (commentId: string) => void;
}

export interface ReviewCommentFormProps {
    reviewId: string;
    onSuccess?: () => void;
}

export type ProgressGaugeProps = {
    /** Avancement de 0 à 1 (borné). */
    ratio: number;
    label: string;
    valueNow: number;
    valueMax: number;
    /** Valeur lue par les lecteurs d'écran. */
    valueText?: string;
    /** Affiche sous la jauge « 0 · x % · valueMax ». */
    showScale?: boolean;
    /** Version mince, sans graduations, losange ni brillance (aperçu). */
    compact?: boolean;
};

export type GlassAvatarProps = {
    /** Photo ou repli (initiales), rendu une seconde fois flouté dans l'anneau. */
    face: ReactNode;
    /** Superpositions au-dessus du verre (bouton de changement, voile d'envoi). */
    children?: ReactNode;
    /** Taille (largeur = hauteur) et typographie du repli. */
    className?: string;
    style?: CSSProperties;
    /** Reflet tournant en continu, ou seulement au survol (avatars de liste). */
    spin?: "always" | "hover";
};

/** Fond des initiales d'un avatar sans photo (cf. ReaderAvatar.styles). */
export type ReaderAvatarTone = "gold" | "deep" | "tinted";

export type ReaderAvatarProps = Omit<GlassAvatarProps, "face"> & {
    userName: string;
    avatar?: string | null;
    tone?: ReaderAvatarTone;
    /** Texte alternatif ; absent, l'avatar est décoratif (nom affiché à côté). */
    alt?: string;
};

export interface SheetDialogProps {
    isOpen: boolean;
    onClose: () => void;
    /** Nom accessible du dialogue. */
    ariaLabel: string;
    /** En-tête (titre, sous-titre) à gauche du bouton de fermeture. */
    header: ReactNode;
    children: ReactNode;
    /** Pied fixe (actions), hors de la zone qui défile. */
    footer?: ReactNode;
    /** Bloque la fermeture (envoi en cours). */
    busy?: boolean;
}

/** Un segment de `FilterSegments` : libellé, compteur, pastille facultative. */
export interface FilterSegment<T extends string> {
    value: T;
    label: string;
    count: number;
    /** Classe de couleur d'une pastille (statut de lecture). */
    dotClass?: string;
}

export interface FilterSegmentsProps<T extends string> {
    segments: FilterSegment<T>[];
    value: T;
    onChange: (value: T) => void;
    ariaLabel: string;
}

/** Pastille de compteur d'un en-tête de collection (« 7 listes en tout »). */
export interface StatChipProps {
    value: number;
    label: string;
    /** Pastille de couleur (statut) ou icône, avant le chiffre. */
    dotClass?: string;
    icon?: IconType;
    primary?: boolean;
}

export interface LibraryControlBarProps {
    children: ReactNode;
}

export interface ConfirmDialogProps {
    open: boolean;
    onCancel: () => void;
    onConfirm: () => void;
    title: string;
    children?: ReactNode;
    confirmLabel?: string;
    warning?: ReactNode;
    loading?: boolean;
    /** `danger` : suppression (bouton rouge, corbeille) ; `default` : action réversible. */
    tone?: "danger" | "default";
    /** Remplace l'icône de l'action (œil barré d'un masquage, qui n'est pas une suppression). */
    confirmIcon?: ReactNode;
}

/**
 * Surtitre en petites capitales dorées (« Relever une citation »). Props du
 * `<p>` transmises (ref, gestionnaires) : déclencheur de bulle possible.
 */
export interface EyebrowProps extends ComponentPropsWithRef<"p"> {
    children: ReactNode;
}

/** Pied d'une `SheetDialog` : action principale, « Annuler » en modale. */
export interface SheetDialogActionsProps {
    submitLabel: string;
    onSubmit: () => void;
    onCancel: () => void;
    /** Envoi en cours : bouton en chargement, « Annuler » inactif. */
    busy: boolean;
    disabled?: boolean;
}

/** Passage en italique à filet doré : citation du fil, mot d'une liste. */
export interface PassageProps {
    children: ReactNode;
    /** `blockquote` pour un texte cité, `p` pour un mot de l'auteur. */
    as?: "blockquote" | "p";
    className?: string;
}

/** Échec de chargement d'un bloc, avec « Réessayer ». */
export interface LoadErrorBannerProps {
    children: ReactNode;
    onRetry: () => void;
    /** Nom accessible du bouton (« Recharger la liste »). */
    retryAriaLabel: string;
    title?: string;
}

export type CardCarouselProps = {
    /** Une carte par enfant, chacune posée dans une case de largeur fixe. */
    children: ReactNode;
    /** Largeur d'une case (défaut : celle d'une `BookCard`, `w-44`). */
    itemClassName?: string;
};

export type CardCarouselSkeletonProps = {
    /** Ce qui charge, lu par les lecteurs d'écran. */
    label: string;
    count?: number;
    itemClassName?: string;
};

export type DiscoverySectionProps = {
    kicker: string;
    title: string;
    loading: boolean;
    error?: unknown;
    onRetry: () => void;
    /** Rien à proposer : la section ne s'affiche pas. */
    isEmpty: boolean;
    /** Ce qui charge ou n'a pas pu charger (« les livres du même rayon »). */
    subject: string;
    itemClassName?: string;
    children: ReactNode;
};

export interface IconMedallionProps {
    size?: "sm" | "md";
    /** Icône décorative (`aria-hidden`). */
    children: ReactNode;
}

export interface KickerProps {
    children: ReactNode;
    /** Lien de retour, cible de 44 px. */
    to?: string;
    className?: string;
}

export interface PageHeaderProps {
    kicker: ReactNode;
    kickerTo?: string;
    title: string;
    lead: string;
    /** Action posée face au titre. */
    aside?: ReactNode;
    size?: "md" | "lg";
    /** Pour amener le focus sur le titre quand la page change d'étape. */
    titleRef?: Ref<HTMLHeadingElement>;
    children?: ReactNode;
}

export interface ListPagerProps {
    /** Rang du premier et du dernier élément affichés. */
    from: number;
    to: number;
    total: number;
    page: number;
    perPage: number;
    onPageChange: (page: number) => void;
}
