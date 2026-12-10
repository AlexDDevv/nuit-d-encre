import { Field, ID, Int, ObjectType } from "type-graphql";
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    Entity,
    Index,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { Book } from "./book";
import { User } from "../user/user";
import { QuoteLike } from "./quote-like";
import {
    ModeratedAtColumn,
    ModerationReasonColumn,
} from "../moderation/moderation-columns";
import type { ReportReason } from "../../../types/moderation";

/**
 * Citation relevée dans un livre : publique par défaut, ou « pour moi seul »
 * (`isPrivate`), indépendamment de la confidentialité de la bibliothèque.
 * Rattachée au livre et à son auteur, pas à une séance de lecture.
 * Le livre et l'auteur sont exposés par FieldResolver (`QuotesResolver`).
 */
@ObjectType()
@Entity({ name: "quote" })
@Index("IDX_quote_book_created", ["book", "createdAt"])
@Index("IDX_quote_user_created", ["user", "createdAt"])
export class Quote extends BaseEntity {
    @Field(() => ID)
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => Book, { onDelete: "CASCADE", nullable: false })
    book!: Book;

    /** Null quand le compte a été effacé (citation publique anonymisée). */
    @ManyToOne(() => User, { onDelete: "SET NULL", nullable: true })
    user!: User | null;

    @Field()
    @Column({ type: "text" })
    text!: string;

    @Field(() => Int, { nullable: true })
    @Column({ type: "int", nullable: true })
    page!: number | null;

    @Field()
    @Column({ type: "boolean", default: false })
    isPrivate!: boolean;

    @Field()
    @Column({ type: "boolean", default: false })
    hasSpoiler!: boolean;

    @OneToMany(() => QuoteLike, (like) => like.quote)
    likes!: QuoteLike[];

    @Field()
    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt!: Date;

    /** Masqué par la modération (lu par son auteur et l'équipe seulement). */
    @ModeratedAtColumn()
    moderatedAt!: Date | null;

    @ModerationReasonColumn()
    moderationReason!: ReportReason | null;

    /** XP accordée par l'ajout : renseignée par `addQuote`, null en lecture. */
    @Field(() => Int, { nullable: true })
    xpGained?: number | null;

    @Field()
    @UpdateDateColumn({ type: "timestamp with time zone" })
    updatedAt!: Date;
}
