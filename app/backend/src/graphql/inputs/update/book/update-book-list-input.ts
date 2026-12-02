import { Field, InputType } from "type-graphql";
import { IsBoolean, IsOptional, Length, MaxLength } from "class-validator";
import { SkipIfEmpty } from "../../../helpers/validation";
import {
    BOOK_LIST_DESCRIPTION_MAX,
    BOOK_LIST_NAME_MAX,
} from "../../create/book/create-book-list-input";

/** Modification d'une liste : nom, description, visibilité. */
@InputType()
export class UpdateBookListInput {
    @Field(() => String, { nullable: true })
    @IsOptional()
    @Length(1, BOOK_LIST_NAME_MAX)
    name?: string;

    @Field(() => String, { nullable: true })
    @SkipIfEmpty()
    @MaxLength(BOOK_LIST_DESCRIPTION_MAX)
    description?: string | null;

    @Field(() => Boolean, { nullable: true })
    @IsOptional()
    @IsBoolean()
    isPrivate?: boolean;
}
