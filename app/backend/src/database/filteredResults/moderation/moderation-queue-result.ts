import { Field, ID, Int, ObjectType } from "type-graphql";
import {
    ReportReasonEnum,
    ReportStatusEnum,
    ReportTargetTypeEnum,
    type ReportReason,
    type ReportStatus,
    type ReportTargetType,
} from "../../../types/moderation";
import { Author } from "../../entities/author/author";
import { Book } from "../../entities/book/book";
import { BookList } from "../../entities/book/book-list";
import { User } from "../../entities/user/user";

@ObjectType()
export class ModerationReasonCount {
    @Field(() => ReportReasonEnum)
    reason!: ReportReason;

    @Field(() => Int)
    count!: number;
}

/** Signaleur d'un contenu : servi à l'admin seul. */
@ObjectType()
export class ModerationReporter {
    /** Null : compte effacé depuis. */
    @Field(() => User, { nullable: true })
    user!: User | null;

    @Field()
    reportedAt!: Date;
}

/** Une ligne de la file : un contenu et ses signalements de la section. */
@ObjectType()
export class ModerationQueueItem {
    /** `<type>:<id>`, clé de cache stable. */
    @Field(() => ID)
    id!: string;

    @Field(() => ReportTargetTypeEnum)
    targetType!: ReportTargetType;

    @Field(() => ID)
    targetId!: string;

    /** Décision la plus récente (`OPEN` dans la section « à traiter »). */
    @Field(() => ReportStatusEnum)
    status!: ReportStatus;

    /** Contenu supprimé depuis le signalement : seul le classement reste. */
    @Field()
    isDeleted!: boolean;

    /** Texte entier, spoiler compris : l'équipe doit le lire pour juger. */
    @Field(() => String, { nullable: true })
    content!: string | null;

    @Field()
    hasSpoiler!: boolean;

    /** Auteur du contenu (null : compte effacé, fiche sans créateur). */
    @Field(() => User, { nullable: true })
    owner!: User | null;

    @Field(() => Book, { nullable: true })
    book!: Book | null;

    @Field(() => Author, { nullable: true })
    author!: Author | null;

    @Field(() => BookList, { nullable: true })
    bookList!: BookList | null;

    @Field(() => ID, { nullable: true })
    userBookId!: string | null;

    @Field(() => Int)
    reportCount!: number;

    /** Du plus signalé au moins signalé : le premier est le motif proposé. */
    @Field(() => [ModerationReasonCount])
    reasons!: ModerationReasonCount[];

    @Field()
    firstReportedAt!: Date;

    @Field()
    lastReportedAt!: Date;

    @Field(() => Date, { nullable: true })
    resolvedAt!: Date | null;

    /** Précisions des signaleurs, sans leur nom, de la plus récente à la plus ancienne. */
    @Field(() => [String])
    details!: string[];

    /** Null hors admin : un modérateur ne sait jamais qui a signalé. */
    @Field(() => [ModerationReporter], { nullable: true })
    reporters!: ModerationReporter[] | null;

    /** Masquage en cours du contenu (null : visible). */
    @Field(() => Date, { nullable: true })
    moderatedAt!: Date | null;

    @Field(() => ReportReasonEnum, { nullable: true })
    moderationReason!: ReportReason | null;

    /** Le lecteur peut trancher (même règle que `assertCanModerate`). */
    @Field()
    canModerate!: boolean;
}

@ObjectType()
export class ModerationQueueResult {
    @Field(() => [ModerationQueueItem])
    items!: ModerationQueueItem[];

    @Field(() => Int)
    totalCount!: number;
}

@ObjectType()
export class ModerationTypeCount {
    @Field(() => ReportTargetTypeEnum)
    targetType!: ReportTargetType;

    @Field(() => Int)
    count!: number;
}

/** Compteurs des sections, de l'onglet et du tableau de bord. */
@ObjectType()
export class ModerationSummary {
    @Field(() => Int)
    open!: number;

    @Field(() => Int)
    hidden!: number;

    @Field(() => Int)
    closed!: number;

    @Field(() => [ModerationTypeCount])
    openByType!: ModerationTypeCount[];

    /** Signalement ouvert le plus ancien (null : rien à traiter). */
    @Field(() => Date, { nullable: true })
    oldestOpenAt!: Date | null;
}
