import { Field, ID, InputType, Int } from "type-graphql";
import {
    IsBoolean,
    IsInt,
    IsISO8601,
    IsOptional,
    Matches,
    Max,
    MaxLength,
    Min,
} from "class-validator";
import { ISO_DATE_PATTERN } from "../../../../utils/paris-date";
import { SkipIfEmpty } from "../../../helpers/validation";

export const READING_NOTE_MAX_LENGTH = 2000;
export const READING_PAGE_MAX = 10000;

/** Page atteinte un jour donné, avec une note facultative (partageable). */
@InputType()
export class AddReadingSessionInput {
    @Field(() => ID)
    userBookId!: string;

    @Field(() => Int)
    @IsInt()
    @Min(0)
    @Max(READING_PAGE_MAX)
    page!: number;

    /** Jour de lecture `YYYY-MM-DD` (défaut : aujourd'hui, heure de Paris). */
    @Field(() => String, { nullable: true })
    @IsOptional()
    @IsISO8601({ strict: true })
    @Matches(ISO_DATE_PATTERN)
    readOn?: string;

    @Field(() => String, { nullable: true })
    @SkipIfEmpty()
    @MaxLength(READING_NOTE_MAX_LENGTH)
    note?: string;

    @Field(() => Boolean, { nullable: true })
    @IsOptional()
    @IsBoolean()
    isShared?: boolean;
}
