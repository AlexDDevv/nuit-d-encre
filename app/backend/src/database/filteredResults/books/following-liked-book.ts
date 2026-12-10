import { Field, Int, ObjectType } from "type-graphql";
import { Book } from "../../entities/book/book";
import { FeedActor } from "../../../graphql/resolvers/user/feed-entry";

/**
 * Livre aimé (recommandé, en favori ou noté 4 ou 5) par des lecteurs que je
 * suis : `likerCount` abonnements distincts, dont les deux plus récents nommés.
 */
@ObjectType()
export class FollowingLikedBook {
    @Field(() => Book)
    book!: Book;

    @Field(() => Int)
    likerCount!: number;

    @Field(() => [FeedActor])
    likers!: FeedActor[];
}
