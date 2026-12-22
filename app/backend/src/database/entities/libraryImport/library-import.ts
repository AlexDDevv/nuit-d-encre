import { Field, ID, ObjectType } from "type-graphql";
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    Entity,
    Index,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../user/user";
import { LibraryImportRow } from "./library-import-row";

/**
 * Import d'une bibliothèque (export Goodreads) : ses lignes sont traitées en
 * plusieurs fois, `finishedAt` est posé quand il n'en reste aucune à chercher.
 */
@ObjectType()
@Entity({ name: "library_import" })
@Index("IDX_library_import_user_created", ["user", "createdAt"])
export class LibraryImport extends BaseEntity {
    @Field(() => ID)
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User, (user) => user.libraryImports, {
        onDelete: "CASCADE",
        nullable: false,
    })
    user!: User;

    /** Le lecteur a demandé à reprendre ses notes, qui sont publiques. */
    @Column({ type: "boolean", default: false })
    includeRatings!: boolean;

    @OneToMany(() => LibraryImportRow, (row) => row.libraryImport)
    rows!: LibraryImportRow[];

    @Field()
    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt!: Date;

    @Field(() => Date, { nullable: true })
    @Column({ type: "timestamp with time zone", nullable: true })
    finishedAt!: Date | null;

    /** Le forfait d'XP est tombé avec cet import (une fois par lecteur). */
    @Field()
    @Column({ type: "boolean", default: false })
    xpGranted!: boolean;

    /** Dernière réponse d'un catalogue ; null tant qu'aucun n'a répondu. */
    @Column({ type: "timestamp with time zone", nullable: true })
    lastProgressAt!: Date | null;
}
