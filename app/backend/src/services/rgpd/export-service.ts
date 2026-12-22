import { User } from "../../database/entities/user/user";
import { ReadingSession } from "../../database/entities/user/reading-session";
import { BookList } from "../../database/entities/book/book-list";
import { Quote } from "../../database/entities/book/quote";
import { QuoteLike } from "../../database/entities/book/quote-like";
import { XpGrant } from "../../database/entities/user/xp-grant";
import { AppError } from "../../middlewares/error-handler";

/**
 * Rassemble toutes les données personnelles d'un utilisateur en un JSON
 * structuré et lisible (droit d'accès art. 15 + portabilité art. 20).
 * Le mot de passe haché et le googleId ne sont jamais inclus.
 */
/** Masquage par la modération, ajouté au seul contenu masqué. */
function masking(
    at: Date | null | undefined,
    reason: string | null | undefined,
) {
    return at ? { masquage: { le: at, motif: reason ?? null } } : {};
}

export const exportUserData = async (userId: string): Promise<string> => {
    const user = await User.findOne({
        where: { id: userId },
        relations: {
            userBooks: { book: true },
            bookReviews: true,
            bookRecommendations: true,
            bookReviewVotes: true,
            actions: true,
            following: true,
            followers: true,
            books: true,
            authors: true,
            readingGoals: true,
            reportsSent: true,
            libraryImports: { rows: true },
        },
        // Une requête par relation : jointes ensemble, elles se multiplient
        // (livres × critiques × journal), des millions de lignes après un import.
        relationLoadStrategy: "query",
    });

    if (!user) {
        throw new AppError("User not found", 404, "NotFoundError");
    }

    const sessions = await ReadingSession.find({
        where: { userBook: { user: { id: userId } } },
        relations: { userBook: { book: true } },
        order: {
            userBook: { book: { title: "ASC" } },
            readingNumber: "ASC",
            readOn: "ASC",
        },
    });

    const quotes = await Quote.find({
        where: { user: { id: userId } },
        relations: { book: true },
        order: { createdAt: "ASC" },
    });
    const lists = await BookList.find({
        where: { user: { id: userId } },
        relations: { items: { book: true } },
        order: { createdAt: "ASC" },
    });
    const likedQuotes = await QuoteLike.count({
        where: { user: { id: userId } },
    });
    const xpGrants = await XpGrant.find({
        where: { user: { id: userId } },
        order: { type: "ASC", xpKey: "ASC" },
    });

    const payload = {
        exportDate: new Date().toISOString(),
        profil: {
            id: user.id,
            email: user.email,
            emailVerifiedAt: user.emailVerifiedAt ?? null,
            userName: user.userName,
            bio: user.bio ?? null,
            bibliothequePartagee: user.isLibraryPublic,
            avatar: user.avatar ?? null,
            banner: user.banner ?? null,
            level: user.level,
            xp: user.xp,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
            derniereVisite: user.lastSeenAt,
            preavisInactiviteEnvoyeLe: user.inactivityNoticeSentAt,
            notificationsVuesLe: user.notificationsSeenAt,
            ...masking(user.profileModeratedAt, user.profileModerationReason),
        },
        bibliotheque: user.userBooks ?? [],
        carnetDeLecture: sessions.map((session) => ({
            livre: session.userBook.book.title,
            lecture: session.readingNumber,
            page: session.page,
            date: session.readOn,
            note: session.note ?? null,
            partagee: session.isShared,
            ...masking(session.moderatedAt, session.moderationReason),
        })),
        critiques: user.bookReviews ?? [],
        citations: quotes.map((quote) => ({
            texte: quote.text,
            page: quote.page,
            livre: quote.book.title,
            privee: quote.isPrivate,
            spoiler: quote.hasSpoiler,
            creeLe: quote.createdAt,
            modifieLe: quote.updatedAt,
            ...masking(quote.moderatedAt, quote.moderationReason),
        })),
        citationsAimees: likedQuotes,
        listes: lists.map((list) => ({
            nom: list.name,
            description: list.description,
            privee: list.isPrivate,
            creeLe: list.createdAt,
            modifieLe: list.updatedAt,
            ...masking(list.moderatedAt, list.moderationReason),
            livres: [...(list.items ?? [])]
                .sort((a, b) => a.position - b.position)
                .map((item) => ({
                    titre: item.book.title,
                    position: item.position,
                    mot: item.note,
                })),
        })),
        signalements: (user.reportsSent ?? []).map((report) => ({
            contenu: report.targetType,
            idContenu: report.targetId,
            motif: report.reason,
            precision: report.details,
            statut: report.status,
            envoyeLe: report.createdAt,
            traiteLe: report.resolvedAt,
        })),
        importsDeBibliotheque: (user.libraryImports ?? []).map(
            (libraryImport) => ({
                lanceLe: libraryImport.createdAt,
                termineLe: libraryImport.finishedAt,
                notesReprises: libraryImport.includeRatings,
                livres: [...(libraryImport.rows ?? [])]
                    .sort((a, b) => a.position - b.position)
                    .map((row) => ({
                        titre: row.title,
                        auteur: row.author,
                        isbn13: row.isbn13,
                        statut: row.status,
                        luLe: row.finishedAt,
                        ajouteLe: row.addedOn,
                        note: row.rating,
                        resultat: row.state,
                    })),
            }),
        ),
        recommandations: user.bookRecommendations ?? [],
        votes: user.bookReviewVotes ?? [],
        journalActivite: user.actions ?? [],
        recompensesXp: xpGrants.map((grant) => ({
            type: grant.type,
            cle: grant.xpKey,
        })),
        abonnements: (user.following ?? []).length,
        abonnes: (user.followers ?? []).length,
        livresAjoutes: user.books ?? [],
        auteursAjoutes: user.authors ?? [],
        defisDeLecture: (user.readingGoals ?? []).map((goal) => ({
            annee: goal.year,
            objectif: goal.target,
            createdAt: goal.createdAt,
            updatedAt: goal.updatedAt,
        })),
    };

    return JSON.stringify(payload, null, 2);
};
