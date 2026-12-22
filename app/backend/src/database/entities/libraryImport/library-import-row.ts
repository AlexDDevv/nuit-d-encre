import { Field, ID, ObjectType } from "type-graphql";
import {
    BaseEntity,
    Column,
    Entity,
    Index,
    ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm";
import { Book } from "../book/book";
import { ReadingStatus } from "../../../types/types";
import { LibraryImportRowState } from "../../../types/library-import";
import { LibraryImport } from "./library-import";

/** Livre d'un import : ce que dit le fichier, et ce qu'il en est advenu. */
@ObjectType()
@Entity({ name: "library_import_row" })
@Index("IDX_library_import_row_import_state", ["libraryImport", "state"])
@Index("IDX_library_import_row_book", ["book"])
export class LibraryImportRow extends BaseEntity {
    @Field(() => ID)
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => LibraryImport, (libraryImport) => libraryImport.rows, {
        onDelete: "CASCADE",
        nullable: false,
    })
    libraryImport!: LibraryImport;

    /** Place dans le fichier (0 en tête). */
    @Column({ type: "int" })
    position!: number;

    @Field()
    @Column({ type: "varchar", length: 255 })
    title!: string;

    @Field()
    @Column({ type: "varchar", length: 200 })
    author!: string;

    @Field(() => String, { nullable: true })
    @Column({ type: "varchar", length: 13, nullable: true })
    isbn13!: string | null;

    /** Même type en base que `user_book.status`. */
    @Column({
        type: "enum",
        enum: ReadingStatus,
        enumName: "user_book_status_enum",
    })
    status!: ReadingStatus;

    /** `YYYY-MM-DD`, seulement pour un livre lu et daté. */
    @Column({ type: "date", nullable: true })
    finishedAt!: string | null;

    /** Jour d'ajout chez Goodreads, `YYYY-MM-DD` : date une note sans date de lecture. */
    @Column({ type: "date", nullable: true })
    addedOn!: string | null;

    @Column({ type: "int", nullable: true })
    rating!: number | null;

    @Column({ type: "int", nullable: true })
    pageCount!: number | null;

    @Column({ type: "varchar", length: 255, nullable: true })
    publisher!: string | null;

    @Column({ type: "int", nullable: true })
    publishedYear!: number | null;

    @Column({
        type: "enum",
        enum: LibraryImportRowState,
        enumName: "library_import_row_state_enum",
        default: LibraryImportRowState.PENDING,
    })
    state!: LibraryImportRowState;

    /** Open Library ne connaît pas ce livre : au tour de Google Books. */
    @Column({ type: "boolean", default: false })
    unknownToOpenLibrary!: boolean;

    /** Recherches externes en échec (panne) : ces lignes passent après les autres. */
    @Column({ type: "int", default: 0 })
    attempts!: number;

    /** Livre du catalogue retenu ; null s'il a été supprimé depuis. */
    @ManyToOne(() => Book, { onDelete: "SET NULL", nullable: true })
    book!: Book | null;
}
