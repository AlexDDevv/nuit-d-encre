import { Field, ID, InputType } from "type-graphql";
import { PaginationInput } from "../shared/pagination-input";

@InputType()
export class ReadingSessionsInput extends PaginationInput {
    @Field(() => ID)
    userBookId!: string;
}
