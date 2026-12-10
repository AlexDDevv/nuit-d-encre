import { dataSource } from "../../database/config/datasource";
import { Author } from "../../database/entities/author/author";
import { Book } from "../../database/entities/book/book";
import { BookRecommendation } from "../../database/entities/book/bookRecommendation";
import { BookReview } from "../../database/entities/book/bookReview";
import { BookReviewComment } from "../../database/entities/book/bookReviewComment";
import { BookReviewVote } from "../../database/entities/book/bookReviewVote";
import { BookList } from "../../database/entities/book/book-list";
import { Quote } from "../../database/entities/book/quote";
import { QuoteLike } from "../../database/entities/book/quote-like";
import { Category } from "../../database/entities/category/category";
import { Report } from "../../database/entities/moderation/report";
import { User } from "../../database/entities/user/user";
import { UserActions } from "../../database/entities/user/user-actions";
import { XpGrant } from "../../database/entities/user/xp-grant";
import { Like, type EntityManager } from "typeorm";

// Détache une contribution de son auteur en mettant la FK userId à NULL,
// sans supprimer la ligne (anonymisation / conservation au catalogue).
const detachUser = (
    manager: EntityManager,
    entity: Function,
    column: string,
    userId: string,
): Promise<unknown> =>
    manager
        .createQueryBuilder()
        .update(entity as any)
        .set({ [column]: null })
        .where(`"${column}Id" = :userId`, { userId })
        .execute();

/**
 * Efface un compte utilisateur de façon conforme au RGPD (art. 17), en une
 * seule transaction :
 * - supprime les données strictement personnelles (votes, likes de citations,
 *   citations privées, signalements envoyés, journal d'activité) et son id dans les clés d'XP des
 *   autres (vote utile, like de citation) ;
 * - anonymise les contributions publiques (critiques, recommandations,
 *   commentaires, citations publiques) en détachant l'identité (userId -> NULL) ;
 * - détache les contributions au catalogue (livres, auteurs, catégories créées) ;
 * - supprime le compte, ce qui déclenche la cascade sur user_book, user_follow
 *   et reading_goal.
 */
export const eraseUserAccount = async (userId: string): Promise<void> => {
    await dataSource.transaction(async (manager) => {
        // 1. Données strictement personnelles : suppression.
        await manager.delete(BookReviewVote, { user: { id: userId } });
        await manager.delete(UserActions, { user: { id: userId } });
        await manager.delete(QuoteLike, { user: { id: userId } });
        // Signalements envoyés : personnels. Ceux qui visent ses contenus
        // partent avec le compte (cascade sur `targetOwner`).
        await manager.delete(Report, { reporter: { id: userId } });
        // Listes de lecture : personnelles, leurs livres partent en cascade.
        await manager.delete(BookList, { user: { id: userId } });
        // Citation « pour moi seul » : personnelle, elle part avec le compte.
        await manager.delete(Quote, { user: { id: userId }, isPrivate: true });
        // Ses votes et likes ont laissé son id dans les clés d'XP de leurs
        // destinataires (`xpKeys.helpfulVote`, `xpKeys.quoteLike`).
        await manager.delete(XpGrant, { xpKey: Like(`%:voter:${userId}`) });
        await manager.delete(XpGrant, { xpKey: Like(`%:liker:${userId}`) });

        // 2. Contributions publiques : anonymisation (SET NULL).
        await detachUser(manager, BookReview, "user", userId);
        await detachUser(manager, BookRecommendation, "user", userId);
        await detachUser(manager, BookReviewComment, "user", userId);
        await detachUser(manager, Quote, "user", userId);

        // 3. Catalogue partagé : détachement (conservé).
        await detachUser(manager, Book, "user", userId);
        await detachUser(manager, Author, "user", userId);
        await detachUser(manager, Category, "createdBy", userId);

        // 4. Compte : suppression (cascade user_book, user_follow, reading_goal,
        // xp_grant).
        await manager.delete(User, { id: userId });
    });
};
