import {
    BaseEntity,
    Column,
    Entity,
    Index,
    ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "./user";

/**
 * Trace qu'une XP a été accordée pour une cible (`xpKey`) : sert uniquement à
 * ne jamais l'accorder deux fois. Séparée du journal d'activité, purgé après
 * 13 mois, elle ne porte ni date ni texte et part avec le compte (cascade).
 * Non exposée en GraphQL.
 */
@Entity()
@Index("UQ_xp_grant_user_type_xpKey", ["user", "type", "xpKey"], {
    unique: true,
})
export class XpGrant extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne(() => User, { onDelete: "CASCADE", nullable: false })
    user!: User;

    @Column({ type: "varchar", length: 255 })
    type!: string;

    @Column({ type: "varchar", length: 255 })
    xpKey!: string;
}
