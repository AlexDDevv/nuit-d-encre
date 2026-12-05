import { Field, ID, Int, ObjectType } from "type-graphql";
import {
    ActivityCategory,
    ActivityCategoryEnum,
} from "../../../services/feed/activity-category";

@ObjectType()
export class FeedActor {
    @Field(() => ID)
    id!: string;

    @Field()
    userName!: string;

    @Field(() => String, { nullable: true })
    avatar?: string | null;

    @Field(() => Int)
    level!: number;
}

@ObjectType()
export class FeedEntry {
    @Field(() => ID)
    id!: string;

    @Field()
    type!: string;

    /** Famille de l'action (`ACTION_CATEGORY`) : icône et filtre du fil. */
    @Field(() => ActivityCategoryEnum)
    category!: ActivityCategory;

    @Field(() => String, { nullable: true })
    metadata?: string | null;

    @Field(() => String, { nullable: true })
    targetId?: string | null;

    /** Texte d'une note de lecture partagée (type READING_NOTE_SHARED seulement). */
    @Field(() => String, { nullable: true })
    note?: string | null;

    @Field()
    createdAt!: Date;

    @Field(() => FeedActor)
    actor!: FeedActor;
}
