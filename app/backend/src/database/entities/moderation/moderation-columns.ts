import { Field } from "type-graphql";
import { Column } from "typeorm";
import {
    REPORT_REASONS,
    ReportReasonEnum,
    type ReportReason,
} from "../../../types/moderation";

/**
 * Colonnes du masquage par la modération, communes à tous les contenus
 * masquables (critique, commentaire, citation, liste, session du carnet).
 * Un contenu masqué n'est lu que par son auteur et l'équipe de modération.
 */
export function ModeratedAtColumn(): PropertyDecorator {
    return Column({ type: "timestamp with time zone", nullable: true });
}

export function ModerationReasonColumn(): PropertyDecorator {
    return Column({
        type: "enum",
        enum: REPORT_REASONS,
        enumName: "report_reason_enum",
        nullable: true,
    });
}

export type ModerationState = {
    moderatedAt: Date | null;
    moderationReason: ReportReason | null;
};

/**
 * Motif du masquage exposé en GraphQL, pour l'encart de l'auteur : un contenu
 * masqué ne parvient qu'à son auteur et à l'équipe.
 */
export function ModerationReasonField(): PropertyDecorator {
    return (target, key) => {
        Field(() => ReportReasonEnum, { nullable: true })(target, key);
        ModerationReasonColumn()(target, key);
    };
}
