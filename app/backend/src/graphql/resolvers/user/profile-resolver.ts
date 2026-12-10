import {
    Arg,
    Authorized,
    Ctx,
    FieldResolver,
    ID,
    Int,
    Mutation,
    Query,
    Resolver,
    Root,
} from "type-graphql";
import { IsNull, Not } from "typeorm";
import { Author } from "../../../database/entities/author/author";
import { Book } from "../../../database/entities/book/book";
import { BookRecommendation } from "../../../database/entities/book/bookRecommendation";
import { BookReview } from "../../../database/entities/book/bookReview";
import { ProfileStats } from "../../../database/entities/user/profile-stats";
import { User } from "../../../database/entities/user/user";
import { UserBook } from "../../../database/entities/user/user-book";
import { Title } from "../../../database/entities/gamification/title";
import {
    getXpNeededForLevel,
    MAX_LEVEL,
} from "../../../services/grind/user-xp-service";
import { AppError } from "../../../middlewares/error-handler";
import { Context, Roles } from "../../../types/types";
import { ReportReasonEnum, type ReportReason } from "../../../types/moderation";
import { getCurrentUser, requireUser } from "../../../utils/current-user";
import {
    canViewLibrary,
    canViewModerated,
    isStaff,
} from "../../../utils/visibility";

@Resolver(() => User)
export class ProfileResolver {
    @FieldResolver(() => String, { nullable: true })
    async email(
        @Root() user: User,
        @Ctx() context: Context,
    ): Promise<string | null> {
        const me = await getCurrentUser(context);
        if (!me) return null;
        if (me.id === user.id || me.role === Roles.Admin) return user.email;
        return null;
    }

    @FieldResolver(() => String, { nullable: true })
    async avatar(
        @Root() user: User,
        @Ctx() context: Context,
    ): Promise<string | null> {
        return (await this.canSeeProfile(user, context))
            ? (user.avatar ?? null)
            : null;
    }

    @FieldResolver(() => String, { nullable: true })
    async banner(
        @Root() user: User,
        @Ctx() context: Context,
    ): Promise<string | null> {
        return (await this.canSeeProfile(user, context))
            ? (user.banner ?? null)
            : null;
    }

    @FieldResolver(() => String, { nullable: true })
    async bio(
        @Root() user: User,
        @Ctx() context: Context,
    ): Promise<string | null> {
        return (await this.canSeeProfile(user, context))
            ? (user.bio ?? null)
            : null;
    }

    @FieldResolver(() => ReportReasonEnum, { nullable: true })
    /** Motif du masquage du profil : titulaire et équipe seulement. */
    async profileModerationReason(
        @Root() user: User,
        @Ctx() context: Context,
    ): Promise<ReportReason | null> {
        const viewer = await getCurrentUser(context);
        if (!user.profileModeratedAt) return null;
        return isStaff(viewer) || viewer?.id === user.id
            ? user.profileModerationReason
            : null;
    }

    /** Bio, avatar et bannière d'un profil masqué : titulaire et équipe seuls. */
    private async canSeeProfile(user: User, context: Context) {
        return canViewModerated(await getCurrentUser(context), user.id, {
            moderatedAt: user.profileModeratedAt,
        });
    }

    @FieldResolver(() => Title, { nullable: true })
    async title(
        @Root() user: User,
        @Ctx() context: Context,
    ): Promise<Title | null> {
        return context.loaders.title.load(user.level);
    }

    /** XP qui manque pour passer au niveau suivant ; null au niveau maximal. */
    @FieldResolver(() => Int, { nullable: true })
    xpForNextLevel(@Root() user: User): number | null {
        return user.level >= MAX_LEVEL ? null : getXpNeededForLevel(user.level);
    }

    @Query(() => User, { nullable: true })
    async getUserProfile(
        @Arg("id", () => ID) id: string,
    ): Promise<User | null> {
        const user = await User.findOne({ where: { id } });
        if (!user) throw new AppError("User not found", 404, "NotFoundError");
        return user;
    }

    /**
     * Compteurs du profil, publics comme le profil, sauf les livres lus :
     * donnée de bibliothèque, réservée à qui peut la voir (`canViewLibrary`).
     */
    @Query(() => ProfileStats)
    async userProfileStats(
        @Arg("id", () => ID) id: string,
        @Ctx() context: Context,
    ): Promise<ProfileStats> {
        const [owner, viewer] = await Promise.all([
            User.findOne({ where: { id } }),
            getCurrentUser(context),
        ]);
        if (!owner) {
            throw new AppError("User not found", 404, "NotFoundError");
        }
        const byOwner = { user: { id } };

        const [added, authors, reviews, recommendations, finished] =
            await Promise.all([
                Book.count({ where: { ...byOwner, isImported: false } }),
                Author.count({ where: byOwner }),
                // Critiques masquées comptées pour leur auteur et l'équipe seuls.
                BookReview.count({
                    where:
                        isStaff(viewer) || viewer?.id === id
                            ? byOwner
                            : { ...byOwner, moderatedAt: IsNull() },
                }),
                BookRecommendation.count({ where: byOwner }),
                canViewLibrary(viewer, owner)
                    ? UserBook.count({
                          where: { ...byOwner, finishedAt: Not(IsNull()) },
                      })
                    : null,
            ]);

        return { added, finished, reviews, authors, recommendations };
    }

    @Query(() => [UserBook])
    async getUserFavoriteBooks(
        @Arg("userId", () => ID) userId: string,
    ): Promise<UserBook[]> {
        return UserBook.createQueryBuilder("userBook")
            .leftJoinAndSelect("userBook.user", "user")
            .leftJoinAndSelect("userBook.book", "book")
            .leftJoinAndSelect("book.author", "author")
            .leftJoinAndSelect("book.category", "category")
            .where("user.id = :userId", { userId })
            .andWhere("userBook.isFavorite = true")
            .orderBy("userBook.favoriteRank", "ASC")
            .getMany();
    }

    @Authorized()
    @Mutation(() => UserBook)
    async setFavoriteBook(
        @Arg("userBookId", () => ID) userBookId: string,
        @Arg("rank", () => Int) rank: number,
        @Ctx() context: Context,
    ): Promise<UserBook> {
        const user = await requireUser(context);

        if (rank < 1 || rank > 3) {
            throw new AppError(
                "Le rang doit être entre 1 et 3",
                400,
                "BadUserInput",
            );
        }

        const userBook = await UserBook.findOne({
            where: { id: userBookId, user: { id: user.id } },
            relations: { user: true, book: { author: true, category: true } },
        });

        if (!userBook) {
            throw new AppError("User book not found", 404, "NotFoundError");
        }

        const existing = await UserBook.findOne({
            where: {
                user: { id: user.id },
                isFavorite: true,
                favoriteRank: rank,
            },
        });

        if (existing && existing.id !== userBookId) {
            existing.isFavorite = false;
            existing.favoriteRank = null;
            await existing.save();
        }

        userBook.isFavorite = true;
        userBook.favoriteRank = rank;
        await userBook.save();

        return userBook;
    }

    @Authorized()
    @Mutation(() => UserBook)
    async removeFavoriteBook(
        @Arg("userBookId", () => ID) userBookId: string,
        @Ctx() context: Context,
    ): Promise<UserBook> {
        const user = await requireUser(context);

        const userBook = await UserBook.findOne({
            where: { id: userBookId, user: { id: user.id } },
            relations: { user: true, book: { author: true, category: true } },
        });

        if (!userBook) {
            throw new AppError("User book not found", 404, "NotFoundError");
        }

        userBook.isFavorite = false;
        userBook.favoriteRank = null;
        await userBook.save();

        return userBook;
    }
}
