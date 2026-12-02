import { Field, Int, ObjectType } from "type-graphql";
import { BookList } from "../../entities/book/book-list";
import { BookListItem } from "../../entities/book/book-list-item";

/** Page de listes visibles par le lecteur, avec leur nombre total. */
@ObjectType()
export class BookListsResult {
    @Field(() => [BookList])
    items!: BookList[];

    @Field(() => Int)
    total!: number;
}

/** Page de livres d'une liste, dans l'ordre, avec leur nombre total. */
@ObjectType()
export class BookListItemsResult {
    @Field(() => [BookListItem])
    items!: BookListItem[];

    @Field(() => Int)
    total!: number;
}
