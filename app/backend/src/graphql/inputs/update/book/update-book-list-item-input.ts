import { Field, InputType } from "type-graphql";
import { MaxLength } from "class-validator";
import { SkipIfEmpty } from "../../../helpers/validation";

export const BOOK_LIST_NOTE_MAX = 280;

/** Petit mot du propriétaire sur un livre de sa liste (`""` l'efface). */
@InputType()
export class UpdateBookListItemInput {
    @Field(() => String, { nullable: true })
    @SkipIfEmpty()
    @MaxLength(BOOK_LIST_NOTE_MAX)
    note?: string | null;
}
