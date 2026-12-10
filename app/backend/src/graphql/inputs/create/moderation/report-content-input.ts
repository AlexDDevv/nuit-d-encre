import { Field, ID, InputType } from "type-graphql";
import { IsEnum, IsOptional, MaxLength } from "class-validator";
import { SkipIfEmpty } from "../../../helpers/validation";
import {
    ReportReasonEnum,
    ReportTargetTypeEnum,
    type ReportReason,
    type ReportTargetType,
} from "../../../../types/moderation";

export const REPORT_DETAILS_MAX_LENGTH = 500;

/** Signalement d'un contenu par un lecteur. */
@InputType()
export class ReportContentInput {
    @Field(() => ReportTargetTypeEnum)
    @IsEnum(ReportTargetTypeEnum)
    targetType!: ReportTargetType;

    @Field(() => ID)
    targetId!: string;

    @Field(() => ReportReasonEnum)
    @IsEnum(ReportReasonEnum)
    reason!: ReportReason;

    /** Précision facultative, obligatoire pour le motif « Autre ». */
    @Field(() => String, { nullable: true })
    @IsOptional()
    @SkipIfEmpty()
    @MaxLength(REPORT_DETAILS_MAX_LENGTH)
    details?: string | null;
}
