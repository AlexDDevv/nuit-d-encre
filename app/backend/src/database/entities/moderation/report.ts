import {
    BaseEntity,
    Column,
    CreateDateColumn,
    Entity,
    Index,
    ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../user/user";
import {
    REPORT_REASONS,
    REPORT_STATUSES,
    REPORT_TARGET_TYPES,
    type ReportReason,
    type ReportStatus,
    type ReportTargetType,
} from "../../../types/moderation";

/**
 * Signalement d'un contenu par un lecteur. La cible est polymorphe
 * (`targetType` + `targetId`, sans clé étrangère) ; son auteur est recopié
 * dans `targetOwner` pour les notifications et l'effacement RGPD. Un seul
 * signalement ouvert par lecteur et par contenu (index unique partiel).
 * Jamais exposé tel quel : la file de modération a ses propres types.
 */
@Entity({ name: "report" })
@Index("IDX_report_target", ["targetType", "targetId"])
@Index("IDX_report_status_created", ["status", "createdAt"])
@Index("IDX_report_target_owner", ["targetOwner"])
@Index("UQ_report_open", ["reporter", "targetType", "targetId"], {
    unique: true,
    where: `"status" = 'OPEN'`,
})
export class Report extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    /** Null quand le compte du signaleur a été effacé. */
    @ManyToOne(() => User, (user) => user.reportsSent, {
        onDelete: "SET NULL",
        nullable: true,
    })
    reporter!: User | null;

    @Column({
        type: "enum",
        enum: REPORT_TARGET_TYPES,
        enumName: "report_target_type_enum",
    })
    targetType!: ReportTargetType;

    @Column({ type: "uuid" })
    targetId!: string;

    /** Auteur du contenu (null : contenu anonymisé ou fiche sans auteur). */
    @ManyToOne(() => User, { onDelete: "CASCADE", nullable: true })
    targetOwner!: User | null;

    @Column({
        type: "enum",
        enum: REPORT_REASONS,
        enumName: "report_reason_enum",
    })
    reason!: ReportReason;

    @Column({ type: "varchar", length: 500, nullable: true })
    details!: string | null;

    @Column({
        type: "enum",
        enum: REPORT_STATUSES,
        enumName: "report_status_enum",
        default: "OPEN",
    })
    status!: ReportStatus;

    @Column({ type: "timestamp with time zone", nullable: true })
    resolvedAt!: Date | null;

    @ManyToOne(() => User, { onDelete: "SET NULL", nullable: true })
    resolvedBy!: User | null;

    @CreateDateColumn({ type: "timestamp with time zone" })
    createdAt!: Date;
}
