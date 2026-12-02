import { Field, InputType } from "type-graphql";
import { IsBoolean, IsOptional, Length, MaxLength } from "class-validator";
import { SkipIfEmpty } from "../../../helpers/validation";

export const BOOK_LIST_NAME_MAX = 80;
export const BOOK_LIST_DESCRIPTION_MAX = 500;

/** Nouvelle liste de livres (« pour moi seul » par défaut). */
@InputType()
export class CreateBookListInput {
    @Field()
    @Length(1, BOOK_LIST_NAME_MAX)
    name!: string;

    @Field(() => String, { nullable: true })
    @SkipIfEmpty()
    @MaxLength(BOOK_LIST_DESCRIPTION_MAX)
    description?: string | null;

    @Field(() => Boolean, { nullable: true })
    @IsOptional()
    @IsBoolean()
    isPrivate?: boolean;
}
