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
import {
    READING_NOTE_MAX_LENGTH,
    READING_PAGE_MAX,
} from "../../create/user/add-reading-session-input";

/** Mise à jour partielle d'une session ; une note vide ou nulle l'efface. */
@InputType()
export class UpdateReadingSessionInput {
    @Field(() => ID)
    id!: string;

    @Field(() => Int, { nullable: true })
    @IsOptional()
    @IsInt()
    @Min(0)
    @Max(READING_PAGE_MAX)
    page?: number;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @IsISO8601({ strict: true })
    @Matches(ISO_DATE_PATTERN)
    readOn?: string;

    @Field(() => String, { nullable: true })
    @SkipIfEmpty()
    @MaxLength(READING_NOTE_MAX_LENGTH)
    note?: string | null;

    @Field(() => Boolean, { nullable: true })
    @IsOptional()
    @IsBoolean()
    isShared?: boolean;
}
