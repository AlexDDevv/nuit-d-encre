import { Field, Int, ObjectType } from "type-graphql";
import { BookReview } from "../../entities/book/bookReview";
import { User } from "../../entities/user/user";

/** Page de comptes, avec le nombre total de résultats de la recherche. */
@ObjectType()
export class AdminUsersResult {
    @Field(() => [User])
    items!: User[];

    @Field(() => Int)
    totalCount!: number;
}

/** Page de critiques, de la plus récente à la plus ancienne. */
@ObjectType()
export class AdminReviewsResult {
    @Field(() => [BookReview])
    items!: BookReview[];

    @Field(() => Int)
    totalCount!: number;
}
