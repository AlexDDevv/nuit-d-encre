import { Field, ID, Int, ObjectType, registerEnumType } from "type-graphql";

/** Événements notifiés au propriétaire du contenu, et seulement eux. */
export const NOTIFICATION_TYPES = [
    "NEW_FOLLOWER",
    "REVIEW_COMMENT",
    "REVIEW_HELPFUL",
    "QUOTE_LIKED",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NotificationTypeEnum = Object.fromEntries(
    NOTIFICATION_TYPES.map((type) => [type, type]),
) as { [K in NotificationType]: K };

registerEnumType(NotificationTypeEnum, { name: "NotificationType" });

/** Abonné ou auteur d'un commentaire. Jamais un votant ni un likeur. */
@ObjectType()
export class NotificationActor {
    @Field(() => ID)
    id!: string;

    @Field()
    userName!: string;

    @Field(() => String, { nullable: true })
    avatar!: string | null;
}

@ObjectType()
export class NotificationBook {
    @Field(() => ID)
    id!: string;

    @Field()
    title!: string;
}

/**
 * Notification calculée à la lecture dans sa table source (aucune table
 * propre). Votes utiles et likes sont groupés par cible et restent anonymes :
 * `actor` y vaut toujours null.
 */
@ObjectType()
export class Notification {
    @Field(() => ID)
    id!: string;

    @Field(() => NotificationTypeEnum)
    type!: NotificationType;

    @Field()
    occurredAt!: Date;

    @Field()
    isNew!: boolean;

    @Field(() => NotificationActor, { nullable: true })
    actor!: NotificationActor | null;

    @Field(() => Int)
    actorCount!: number;

    @Field(() => NotificationBook, { nullable: true })
    book!: NotificationBook | null;

    @Field(() => ID, { nullable: true })
    reviewId!: string | null;

    @Field(() => ID, { nullable: true })
    quoteId!: string | null;

    @Field(() => String, { nullable: true })
    commentExcerpt!: string | null;

    @Field(() => String, { nullable: true })
    quoteExcerpt!: string | null;

    @Field()
    quoteHasSpoiler!: boolean;
}

/** Ce que chaque source renvoie, avant la fusion qui pose `isNew`. */
export type NotificationDraft = Omit<Notification, "isNew">;
