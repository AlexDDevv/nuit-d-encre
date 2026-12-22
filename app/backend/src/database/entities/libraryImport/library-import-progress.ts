import { Field, Int, ObjectType } from "type-graphql";

/** Avancement d'un import, en nombre de lignes du fichier. */
@ObjectType()
export class LibraryImportProgress {
    @Field(() => Int)
    total!: number;

    @Field(() => Int)
    pending!: number;

    @Field(() => Int)
    added!: number;

    @Field(() => Int)
    alreadyThere!: number;

    @Field(() => Int)
    notFound!: number;
}
