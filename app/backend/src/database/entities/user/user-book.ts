/**
 * @packageDocumentation
 * @category Entities
 * @description
 * This module defines the UserBook entity for the database.
 * It represents the relationship between a user and a book in the user's
 * personal library, including reading status, visibility, and reading timeline.
 * It enforces a single entry per (user, book) pair and provides indexes to
 * optimize lookups by user and by book.
 *
 * Note: Ratings and reviews are managed via the BookReview entity.
 * Recommendations are managed via the BookRecommendation entity.
 */

import { Field, ID, Int, ObjectType, registerEnumType } from "type-graphql";
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    Entity,
    Index,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    Unique,
    UpdateDateColumn,
} from "typeorm";
import { User } from "./user";
import { Book } from "../book/book";
import { ReadingSession } from "./reading-session";
import { ReadingStatus } from "../../../types/types";

/**
 * Registers the ReadingStatus enum in the GraphQL schema.
 * @see {@link ReadingStatus}
 */
registerEnumType(ReadingStatus, { name: "ReadingStatus" });

/**
 * UserBook Entity
 * @description
 * Represents a user's entry for a given book in their personal library.
 *
 * @param name is the entity's name in the database.
 *
 * This class defines the structure of the user-book relationship:
 * - `id`: unique identifier for the user-book entry.
 * - `user`: the owner of the library entry (foreign key).
 * - `book`: the referenced book (foreign key).
 * - `status`: reading status (TO_READ, READING, READ, PAUSED, ABANDONED).
 * - `startedAt`: optional date when the user started reading the book.
 * - `finishedAt`: optional date when the user finished reading the book.
 * - `createdAt`: timestamp when the entry was created.
 * - `updatedAt`: timestamp when the entry was last updated.
 *
 * Constraints and indexes:
 * - Unique constraint `UQ_user_book` on (`user`, `book`) ensures a book
 *   appears at most once in a user's library.
 * - Index `IDX_user` on `user` optimizes queries filtering by user.
 * - Index `IDX_book` on `book` optimizes queries filtering by book.
 *
 * @example
 * ```typescript
 * // Create or update a user-book entry
 * const userBook = new UserBook();
 * userBook.user = userInstance;      // existing User
 * userBook.book = bookInstance;      // existing Book
 * userBook.status = ReadingStatus.READING;
 * await userBook.save();
 * ```
 *
 * Decorators used:
 * - `@Entity()`: Declares the class as a database entity.
 * - `@PrimaryGeneratedColumn()`: Auto-generates a primary key.
 * - `@Column()`: Maps properties to database columns.
 * - `@ManyToOne()`: Defines many-to-one relationships.
 * - `@Unique()`: Enforces a uniqueness constraint across columns.
 * - `@Index()`: Creates indexes for faster lookups.
 * - `@CreateDateColumn()` / `@UpdateDateColumn()`: Automatic timestamps.
 * - `@Field()`: Exposes fields to the GraphQL schema.
 */
@ObjectType()
@Entity({ name: "user_book" })
@Unique("UQ_user_book", ["user", "book"])
@Index("IDX_user", ["user"])
@Index("IDX_user_book_user_finished", ["user", "finishedAt"])
@Index("IDX_book", ["book"])
export class UserBook extends BaseEntity {
    /**
     * Unique identifier for the user-book entry
     * @description
     * Auto-generated primary key.
     */
    @Field(() => ID)
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    /**
     * The user who owns this library entry
     * @description
     * Many-to-one relationship with the User entity.
     * `onDelete: "CASCADE"` removes related entries if the user is deleted.
     */
    @ManyToOne(() => User, (user) => user.userBooks, { onDelete: "CASCADE" })
    @Field(() => User)
    user!: User;

    /**
     * The referenced book
     * @description
     * Many-to-one relationship with the Book entity.
     * `onDelete: "CASCADE"` removes related entries if the book is deleted.
     */
    @ManyToOne(() => Book, (book) => book.userBooks, { onDelete: "CASCADE" })
    @Field(() => Book)
    book!: Book;

    /**
     * Reading status for this book
     * @description
     * One of the values defined in ReadingStatus.
     * Defaults to TO_READ.
     */
    @Field(() => ReadingStatus)
    @Column({
        type: "enum",
        enum: ReadingStatus,
        default: ReadingStatus.TO_READ,
    })
    status!: ReadingStatus;

    /**
     * Reading start date
     * @description
     * Optional date when the user started reading the book.
     */
    @Field(() => String, { nullable: true })
    @Column({ type: "date", nullable: true })
    startedAt?: string | null;

    /**
     * Reading finish date
     * @description
     * Optional date when the user finished reading the book.
     * Colonne `date` : TypeORM la lit et l'écrit en chaîne `YYYY-MM-DD`
     * (le scalaire DateTimeISO refuserait cette valeur). Posée au passage à
     * « lu » ; compte pour le défi de lecture de son année.
     */
    @Field(() => String, { nullable: true })
    @Column({ type: "date", nullable: true })
    finishedAt?: string | null;

    /**
     * Numéro de la lecture en cours (1 pour la première, incrémenté à chaque
     * relecture). Les séances de progression sont rattachées à ce numéro.
     */
    @Field(() => Int)
    @Column({ type: "int", default: 1 })
    readingNumber!: number;

    /** Séances de progression (non exposées : passent par les resolvers). */
    @OneToMany(() => ReadingSession, (session) => session.userBook)
    sessions!: ReadingSession[];

    /**
     * Indicates whether this book is marked as a favorite
     * @description
     * Boolean flag to mark the book as a favorite in the user's library.
     * Defaults to false.
     */
    @Field()
    @Column({ type: "boolean", default: false })
    isFavorite!: boolean;

    /**
     * Ranking of favorite books
     * @description
     * Optional numeric rank for ordering favorite books.
     * Useful for displaying favorites in a specific order.
     */
    @Field(() => Int, { nullable: true })
    @Column({ type: "int", nullable: true })
    favoriteRank?: number | null;

    /**
     * Timestamp when the entry was created
     * @description
     * Automatically set when the entry is created.
     */
    @Field()
    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt!: Date;

    /**
     * Timestamp when the entry was last updated
     * @description
     * Automatically updated whenever the entry is modified.
     */
    @Field()
    @UpdateDateColumn({ type: "timestamp with time zone" })
    updatedAt!: Date;
}
