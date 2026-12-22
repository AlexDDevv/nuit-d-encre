import { Field, ID, ObjectType } from "type-graphql";
import {
    BaseEntity,
    Column,
    Entity,
    Index,
    OneToMany,
    PrimaryGeneratedColumn,
} from "typeorm";
import { Roles, UserRole } from "../../../types/types";
import { Book } from "../book/book";
import { UserActions } from "./user-actions";
import { Author } from "../author/author";
import { UserBook } from "./user-book";
import { BookReview } from "../book/bookReview";
import { BookRecommendation } from "../book/bookRecommendation";
import { BookReviewVote } from "../book/bookReviewVote";
import { Title } from "../gamification/title";
import { LibraryImport } from "../libraryImport/library-import";
import { ReadingGoal } from "../gamification/reading-goal";
import { UserFollow } from "./user-follow";
import {
    ModeratedAtColumn,
    ModerationReasonColumn,
} from "../moderation/moderation-columns";
import type { ReportReason } from "../../../types/moderation";
import { Report } from "../moderation/report";

/**
 * Represents a user entity in the database.
 * @param name is the entity's name in database.
 * This class defines the structure of the user entity in database:
 * - `id`: unique identifier for the user.
 * - `email`: user's email address (unique).
 * - `hashedPassword`: the user's password stored in a hashed format (not exposed via GraphQL).
 * - `userName`: the user's name.
 * - `role`: the user's role (defaults to `Roles.User`).
 * - `books`: list of books created by the user (relation to the `Book` entity).
 * - `level`: level reached by the user.
 * - `xp`: user experience earned by actions.
 * - `actions`: actions that allow the user to gain experience.
 * - `isLibraryPublic`: whether the library is shared (private by default).
 *
 * Relations are NOT exposed in GraphQL by default: they would leak private
 * data (votes, XP log…) as soon as a resolver loads them. Expose what is
 * public through an explicit FieldResolver that applies visibility rules.
 * - `createdAt`: timestamp of when the user was created.
 * - `updatedAt`: timestamp of when the user was last updated.
 *
 * The class also leverages the following decorators:
 * - `@Column()`: Tells TypeORM to store the property in the database.
 * - `@Field()`: Exposes the property in the GraphQL schema (via type-graphql).
 *
 * For `createdAt` and `updatedAt`, the timestamps are automatically set by the database.
 */
@ObjectType()
@Entity({ name: "user" })
export class User extends BaseEntity {
    @Field(() => ID)
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ length: 254, unique: true })
    email!: string;

    @Column({ type: "varchar", length: 255, nullable: true })
    hashedPassword?: string | null;

    // Version de session incluse dans le JWT (non exposée) : l'incrémenter
    // révoque tous les jetons émis. Voir auth-service (issueSession, whoami).
    @Column({ type: "int", default: 0 })
    tokenVersion!: number;

    // Date de vérification de l'adresse (lien reçu par email, ou compte
    // Google). Null : connexion par mot de passe refusée. Non exposée.
    @Column({ type: "timestamptz", nullable: true })
    emailVerifiedAt?: Date | null;

    // Dernière visite (session lue, au plus une écriture par jour) : base du
    // délai de trois ans avant l'effacement d'un compte inactif. Non exposée.
    @Index("IDX_user_last_seen")
    @Column({ type: "timestamptz", default: () => "now()" })
    lastSeenAt!: Date;

    // Préavis d'effacement pour inactivité envoyé ; remis à null à la visite
    // suivante. Non exposé.
    @Column({ type: "timestamptz", nullable: true })
    inactivityNoticeSentAt!: Date | null;

    // Dernière ouverture des notifications : ce qui est plus récent est
    // « nouveau ». Null tant que le lecteur ne les a jamais ouvertes. Non exposée.
    @Column({ type: "timestamptz", nullable: true })
    notificationsSeenAt!: Date | null;

    // Identifiant Google (`sub`) pour les comptes liés à Google. Non exposé en GraphQL.
    @Column({ type: "varchar", length: 255, nullable: true, unique: true })
    googleId?: string | null;

    @Field()
    @Column({ length: 100 })
    userName!: string;

    @Field()
    @Column({
        type: "enum",
        enum: Roles,
        default: Roles.User,
    })
    role!: UserRole;

    @OneToMany(() => Book, (book) => book.user)
    books!: Book[];

    @OneToMany(() => Author, (author) => author.user)
    authors!: Author[];

    @Field()
    @Column()
    level!: number;

    @Field()
    @Column()
    xp!: number;

    // Exposé par FieldResolver (ProfileResolver) : vide pour un tiers si le
    // profil est masqué.
    @Column({ type: "text", nullable: true })
    avatar?: string | null;

    // Exposé par FieldResolver (ProfileResolver) : vide pour un tiers si le
    // profil est masqué.
    @Column({ type: "text", nullable: true })
    banner?: string | null;

    // Exposé par FieldResolver (ProfileResolver) : vide pour un tiers si le
    // profil est masqué.
    @Column({ type: "varchar", length: 300, nullable: true })
    bio?: string | null;

    // Partage de la bibliothèque sur le profil et dans les fils d'activité.
    // Privé par défaut ; règles dans utils/visibility.ts.
    @Field(() => Boolean)
    @Column({ type: "boolean", default: false })
    isLibraryPublic!: boolean;

    /**
     * Profil masqué par la modération : bio, avatar et bannière lus vides par
     * les autres lecteurs. Jamais exposé tel quel.
     */
    @ModeratedAtColumn()
    profileModeratedAt!: Date | null;

    @ModerationReasonColumn()
    profileModerationReason!: ReportReason | null;

    // Computed via FieldResolver in ProfileResolver - not stored in DB
    @Field(() => Title, { nullable: true })
    title?: Title | null;

    /** Signalements envoyés (export RGPD). Jamais exposé. */
    @OneToMany(() => Report, (report) => report.reporter)
    reportsSent!: Report[];

    @OneToMany(() => UserActions, (action) => action.user)
    actions!: UserActions[];

    @OneToMany(() => UserFollow, (f) => f.follower)
    following!: UserFollow[];

    @OneToMany(() => UserFollow, (f) => f.following)
    followers!: UserFollow[];

    @OneToMany(() => UserBook, (ub) => ub.user)
    userBooks!: UserBook[];

    @OneToMany(() => BookReview, (review) => review.user)
    bookReviews!: BookReview[];

    @OneToMany(
        () => BookRecommendation,
        (recommendation) => recommendation.user,
    )
    bookRecommendations!: BookRecommendation[];

    @OneToMany(() => BookReviewVote, (vote) => vote.user)
    bookReviewVotes!: BookReviewVote[];

    @OneToMany(() => ReadingGoal, (goal) => goal.user)
    readingGoals!: ReadingGoal[];

    /** Imports de bibliothèque (non exposés : `myLatestLibraryImport`). */
    @OneToMany(() => LibraryImport, (libraryImport) => libraryImport.user)
    libraryImports!: LibraryImport[];

    @Field()
    @Column({ default: () => "CURRENT_TIMESTAMP" })
    createdAt!: Date;

    @Field()
    @Column({
        default: () => "CURRENT_TIMESTAMP",
        onUpdate: "CURRENT_TIMESTAMP",
    })
    updatedAt!: Date;
}

@ObjectType()
export class LogInResponse {
    @Field()
    message!: string;

    @Field(() => Boolean)
    cookieSet!: boolean;
}
