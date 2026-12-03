import { Field, InputType } from "type-graphql";
import { IsOptional, Length } from "class-validator";
import {
    QUOTE_MAX_LENGTH,
    QuoteFieldsInput,
} from "../../create/book/create-quote-input";

/** Modification d'une citation par son auteur ; `page: null` efface la page. */
@InputType()
export class UpdateQuoteInput extends QuoteFieldsInput {
    @Field({ nullable: true })
    @IsOptional()
    @Length(1, QUOTE_MAX_LENGTH)
    text?: string;
}
