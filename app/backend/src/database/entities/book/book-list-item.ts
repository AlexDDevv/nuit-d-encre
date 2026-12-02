import { Field, ID, Int, ObjectType } from "type-graphql";
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    Entity,
    Index,
    ManyToOne,
    PrimaryGeneratedColumn,
    Unique,
} from "typeorm";
import { Book } from "./book";
import { BookList } from "./book-list";

/**
 * Livre d'une liste : sa place (0 en tête) et le petit mot facultatif du
 * propriétaire. Un livre une seule fois par liste. Le livre est exposé par
 * FieldResolver.
 */
@ObjectType()
@Entity({ name: "book_list_item" })
@Unique("UQ_book_list_item_list_book", ["list", "book"])
@Index("IDX_book_list_item_book", ["book"])
@Index("IDX_book_list_item_list_position", ["list", "position"])
export class BookListItem extends BaseEntity {
    @Field(() => ID)
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => BookList, (list) => list.items, {
        onDelete: "CASCADE",
        nullable: false,
    })
    list!: BookList;

    @ManyToOne(() => Book, { onDelete: "CASCADE", nullable: false })
    book!: Book;

    @Field(() => Int)
    @Column({ type: "int" })
    position!: number;

    @Field(() => String, { nullable: true })
    @Column({ type: "varchar", length: 280, nullable: true })
    note!: string | null;

    @Field()
    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt!: Date;
}
