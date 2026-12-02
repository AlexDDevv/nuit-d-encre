import {
    BaseEntity,
    CreateDateColumn,
    Entity,
    ManyToOne,
    PrimaryGeneratedColumn,
    Unique,
} from "typeorm";
import { User } from "../user/user";
import { Quote } from "./quote";

/**
 * Like d'une citation : un par lecteur et par citation. Jamais exposé, le
 * lecteur qui aime reste anonyme (seuls les compteurs sortent).
 */
@Entity({ name: "quote_like" })
@Unique("UQ_quote_like_user_quote", ["user", "quote"])
export class QuoteLike extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => Quote, (quote) => quote.likes, {
        onDelete: "CASCADE",
        nullable: false,
    })
    quote!: Quote;

    @ManyToOne(() => User, { onDelete: "CASCADE", nullable: false })
    user!: User;

    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt!: Date;
}
