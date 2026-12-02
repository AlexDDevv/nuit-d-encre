import { Field, InputType, Int } from "type-graphql";
import { IsBoolean, IsInt, IsOptional, Length, Min } from "class-validator";
import { QUOTE_MAX_LENGTH } from "../../create/book/create-quote-input";

/** Modification d'une citation par son auteur ; `page: null` efface la page. */
@InputType()
export class UpdateQuoteInput {
    @Field({ nullable: true })
    @IsOptional()
    @Length(1, QUOTE_MAX_LENGTH)
    text?: string;

    @Field(() => Int, { nullable: true })
    @IsOptional()
    @IsInt()
    @Min(1)
    page?: number | null;

    @Field(() => Boolean, { nullable: true })
    @IsOptional()
    @IsBoolean()
    isPrivate?: boolean;

    @Field(() => Boolean, { nullable: true })
    @IsOptional()
    @IsBoolean()
    hasSpoiler?: boolean;
}
