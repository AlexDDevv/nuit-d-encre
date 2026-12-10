import { Field, ID, Int, ObjectType } from "type-graphql";
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    Entity,
    Index,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { UserBook } from "./user-book";
import { ReadingReward } from "./reading-reward";
import {
    ModeratedAtColumn,
    ModerationReasonColumn,
} from "../moderation/moderation-columns";
import type { ReportReason } from "../../../types/moderation";

/**
 * Séance de lecture : page atteinte un jour donné pour une lecture d'un livre
 * de la bibliothèque (`readingNumber` distingue les relectures). Une note
 * facultative peut être partagée. Supprimée avec l'entrée de bibliothèque.
 */
@ObjectType()
@Entity({ name: "reading_session" })
@Index("IDX_reading_session_book_reading", [
    "userBook",
    "readingNumber",
    "readOn",
])
export class ReadingSession extends BaseEntity {
    @Field(() => ID)
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => UserBook, (userBook) => userBook.sessions, {
        onDelete: "CASCADE",
        nullable: false,
    })
    userBook!: UserBook;

    @Field(() => Int)
    @Column({ type: "int", default: 1 })
    readingNumber!: number;

    @Field(() => Int)
    @Column({ type: "int" })
    page!: number;

    /** Jour de lecture, `YYYY-MM-DD` (heure de Paris). */
    @Field(() => String)
    @Column({ type: "date" })
    readOn!: string;

    @Field(() => String, { nullable: true })
    @Column({ type: "text", nullable: true })
    note?: string | null;

    @Field()
    @Column({ type: "boolean", default: false })
    isShared!: boolean;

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

    /** XP gagnée par la saisie : renseignée par les mutations, null en lecture. */
    @Field(() => ReadingReward, { nullable: true })
    reward?: ReadingReward | null;
}
