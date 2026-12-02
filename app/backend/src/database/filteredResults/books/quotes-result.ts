import { Field, Int, ObjectType } from "type-graphql";
import { Quote } from "../../entities/book/quote";

/** Page de citations visibles par le lecteur, avec leur nombre total. */
@ObjectType()
export class QuotesResult {
    @Field(() => [Quote])
    items!: Quote[];

    @Field(() => Int)
    total!: number;
}
