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
import { User } from "../user/user";
import { BookListItem } from "./book-list-item";
import {
    ModeratedAtColumn,
    ModerationReasonColumn,
} from "../moderation/moderation-columns";
import type { ReportReason } from "../../../types/moderation";

/**
 * Liste de livres d'un lecteur : rangement pour soi (« pour moi seul », par
 * défaut) ou sélection publique partageable. Contient des livres du
 * catalogue, qu'ils soient ou non dans sa bibliothèque. Le propriétaire est
 * exposé par FieldResolver (`BookListsResolver`).
 */
@ObjectType()
@Entity({ name: "book_list" })
@Index("IDX_book_list_user_updated", ["user", "updatedAt"])
export class BookList extends BaseEntity {
    @Field(() => ID)
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User, { onDelete: "CASCADE", nullable: false })
    user!: User;

    @Field()
    @Column({ type: "varchar", length: 80 })
    name!: string;

    @Field(() => String, { nullable: true })
    @Column({ type: "varchar", length: 500, nullable: true })
    description!: string | null;

    @Field()
    @Column({ type: "boolean", default: true })
    isPrivate!: boolean;

    @OneToMany(() => BookListItem, (item) => item.list)
    items!: BookListItem[];

    @Field()
    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt!: Date;

    /** Masqué par la modération (lu par son auteur et l'équipe seulement). */
    @ModeratedAtColumn()
    moderatedAt!: Date | null;

    @ModerationReasonColumn()
    moderationReason!: ReportReason | null;

    @Field()
    @UpdateDateColumn({ type: "timestamp with time zone" })
    updatedAt!: Date;

    /**
     * Première publication (publique et au moins trois livres) : date de
     * l'annonce du fil, qui ne remonte pas à chaque republication. Non exposé.
     */
    @Column({ type: "timestamp with time zone", nullable: true })
    publishedAt!: Date | null;

    /** XP accordée par la mutation (première liste publique), null en lecture. */
    @Field(() => Int, { nullable: true })
    xpGained?: number | null;
}
