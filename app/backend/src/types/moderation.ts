import { registerEnumType } from "type-graphql";

/**
 * Contenus signalables : tout ce qu'un lecteur écrit ou dépose. Source unique
 * (enum Postgres `report_target_type_enum`, enum GraphQL) : une cible ajoutée
 * ici demande une migration.
 */
export const REPORT_TARGET_TYPES = [
    "REVIEW",
    "REVIEW_COMMENT",
    "QUOTE",
    "BOOK_LIST",
    "READING_NOTE",
    "PROFILE",
    "BOOK",
    "AUTHOR",
] as const;

export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

/** Motifs d'un signalement (et d'un masquage). */
export const REPORT_REASONS = [
    "SPAM",
    "HARASSMENT",
    "SEXUAL",
    "UNMARKED_SPOILER",
    "WRONG_INFO",
    "OTHER",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

/**
 * Cycle d'un signalement : ouvert, puis contenu masqué, classé sans suite, ou
 * fiche corrigée (livre, auteur).
 */
export const REPORT_STATUSES = [
    "OPEN",
    "HIDDEN",
    "DISMISSED",
    "RESOLVED",
] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Fiches du catalogue : corrigées plutôt que masquées. */
export const CATALOG_TARGET_TYPES: readonly ReportTargetType[] = [
    "BOOK",
    "AUTHOR",
];

/**
 * Le motif convient-il à la cible ? « Informations erronées » ne vaut que pour
 * une fiche du catalogue, « divulgâchage » que pour un texte sur un livre.
 */
export function isReasonAllowed(
    targetType: ReportTargetType,
    reason: ReportReason,
): boolean {
    const isCatalog = CATALOG_TARGET_TYPES.includes(targetType);
    if (reason === "WRONG_INFO") return isCatalog;
    if (reason === "UNMARKED_SPOILER") {
        return !isCatalog && targetType !== "PROFILE";
    }
    return true;
}

const asEnum = <T extends string>(values: readonly T[]) =>
    Object.fromEntries(values.map((value) => [value, value])) as {
        [K in T]: K;
    };

/** Enums GraphQL : l'API refuse d'elle-même une valeur inconnue. */
export const ReportTargetTypeEnum = asEnum(REPORT_TARGET_TYPES);
export const ReportReasonEnum = asEnum(REPORT_REASONS);
export const ReportStatusEnum = asEnum(REPORT_STATUSES);

registerEnumType(ReportTargetTypeEnum, { name: "ReportTargetType" });
registerEnumType(ReportReasonEnum, { name: "ReportReason" });
registerEnumType(ReportStatusEnum, { name: "ReportStatus" });

/**
 * Décisions de l'équipe : masquer (contenu, profil), classer sans suite,
 * marquer une fiche du catalogue comme corrigée.
 */
export const MODERATION_ACTIONS = ["HIDE", "DISMISS", "RESOLVE"] as const;

export type ModerationAction = (typeof MODERATION_ACTIONS)[number];

export const ModerationActionEnum = asEnum(MODERATION_ACTIONS);

registerEnumType(ModerationActionEnum, { name: "ModerationAction" });

/**
 * Sections de la file : à traiter, masqués (masquage en cours), classés
 * (classés sans suite, fiches corrigées, masquages levés).
 */
export const MODERATION_SECTIONS = ["OPEN", "HIDDEN", "CLOSED"] as const;

export type ModerationSection = (typeof MODERATION_SECTIONS)[number];

export const ModerationSectionEnum = asEnum(MODERATION_SECTIONS);

registerEnumType(ModerationSectionEnum, { name: "ModerationSection" });
