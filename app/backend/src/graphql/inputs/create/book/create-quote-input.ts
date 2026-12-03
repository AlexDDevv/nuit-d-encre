import { Field, ID, InputType, Int } from "type-graphql";
import { IsBoolean, IsInt, IsOptional, Length, Min } from "class-validator";

export const QUOTE_MAX_LENGTH = 1000;

/** Champs facultatifs d'une citation, communs à la création et à la modification. */
@InputType()
export class QuoteFieldsInput {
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

/** Citation relevée dans un livre (publique par défaut). */
@InputType()
export class CreateQuoteInput extends QuoteFieldsInput {
    @Field(() => ID)
    bookId!: string;

    @Field()
    @Length(1, QUOTE_MAX_LENGTH)
    text!: string;
}
