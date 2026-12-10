import { Field, ID, InputType } from "type-graphql";
import { IsBoolean, IsEnum, IsOptional } from "class-validator";
import {
    ModerationActionEnum,
    ReportReasonEnum,
    ReportTargetTypeEnum,
    type ModerationAction,
    type ReportReason,
    type ReportTargetType,
} from "../../../../types/moderation";

/** Contenu visé par une décision de modération. */
@InputType()
export class ModerationTargetInput {
    @Field(() => ReportTargetTypeEnum)
    @IsEnum(ReportTargetTypeEnum)
    targetType!: ReportTargetType;

    @Field(() => ID)
    targetId!: string;
}

/** Décision sur les signalements ouverts d'un contenu. */
@InputType()
export class ModerationDecisionInput extends ModerationTargetInput {
    @Field(() => ModerationActionEnum)
    @IsEnum(ModerationActionEnum)
    action!: ModerationAction;

    /** Motif du masquage ; par défaut, le plus fréquent des signalements. */
    @Field(() => ReportReasonEnum, { nullable: true })
    @IsOptional()
    @IsEnum(ReportReasonEnum)
    reason?: ReportReason | null;

    /** Profil masqué : remplace aussi le pseudo par « Lecteur-xxxx ». */
    @Field(() => Boolean, { nullable: true })
    @IsOptional()
    @IsBoolean()
    resetUserName?: boolean;
}
