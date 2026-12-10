import { dataSource } from "../../database/config/datasource";
import { Author } from "../../database/entities/author/author";
import { Book } from "../../database/entities/book/book";
import { BookRecommendation } from "../../database/entities/book/bookRecommendation";
import { BookReview } from "../../database/entities/book/bookReview";
import { BookReviewComment } from "../../database/entities/book/bookReviewComment";
import { BookReviewVote } from "../../database/entities/book/bookReviewVote";
import { Quote } from "../../database/entities/book/quote";
import { QuoteLike } from "../../database/entities/book/quote-like";
import { BookList } from "../../database/entities/book/book-list";
import { Category } from "../../database/entities/category/category";
import { User } from "../../database/entities/user/user";
import { UserActions } from "../../database/entities/user/user-actions";
import { XpGrant } from "../../database/entities/user/xp-grant";
import { Like } from "typeorm";
import { Report } from "../../database/entities/moderation/report";
import { eraseUserAccount } from "./erasure-service";

jest.mock("../../database/config/datasource", () => ({
    dataSource: { transaction: jest.fn() },
}));

const transactionMock = dataSource.transaction as jest.Mock;

// Risque : l'effacement du compte laisse des données personnelles, ou casse le
// catalogue partagé au lieu de l'anonymiser.
describe("eraseUserAccount", () => {
    it("supprime le personnel, anonymise les contributions et détache le catalogue en une transaction", async () => {
        const deletes: unknown[] = [];
        const setNulls: { target: unknown; where: unknown }[] = [];

        const manager = {
            delete: jest.fn(async (entity: unknown) => {
                deletes.push(entity);
            }),
            createQueryBuilder: jest.fn(() => {
                const qb: Record<string, unknown> = {};
                let target: unknown;
                let where: unknown;
                qb.update = (t: unknown) => {
                    target = t;
                    return qb;
                };
                qb.set = () => qb;
                qb.where = (condition: unknown) => {
                    where = condition;
                    return qb;
                };
                qb.execute = async () => {
                    setNulls.push({ target, where });
                };
                return qb;
            }),
        };

        transactionMock.mockImplementation(async (cb) => cb(manager));

        await eraseUserAccount("user-123");

        expect(transactionMock).toHaveBeenCalledTimes(1);
        // Données strictement personnelles supprimées
        expect(deletes).toContain(BookReviewVote);
        expect(deletes).toContain(UserActions);
        // Listes de lecture (leurs livres partent en cascade)
        expect(deletes).toContain(BookList);
        // Compte supprimé en dernier (déclenche la cascade user_book/user_follow)
        expect(deletes[deletes.length - 1]).toBe(User);
        // Contributions anonymisées / détachées (SET NULL)
        const targets = setNulls.map((s) => s.target);
        expect(targets).toEqual(
            expect.arrayContaining([
                BookReview,
                BookRecommendation,
                BookReviewComment,
                Book,
                Author,
                Category,
            ]),
        );

        // La colonne FK détachée doit correspondre à l'entité (régression : Category
        // utilise "createdById", pas "userId")
        const findSetNull = (entity: unknown) =>
            setNulls.find((s) => s.target === entity);

        expect(findSetNull(Category)?.where).toEqual(
            expect.stringContaining("createdById"),
        );
        for (const entity of [
            BookReview,
            BookRecommendation,
            BookReviewComment,
            Book,
            Author,
        ]) {
            expect(findSetNull(entity)?.where).toEqual(
                expect.stringContaining('"userId"'),
            );
        }
    });
});

// Risque : un compte effacé laisse ses citations privées ou ses likes, ou fait
// disparaître ses citations publiques de la vitrine au lieu de les anonymiser.
describe("eraseUserAccount — citations", () => {
    it("supprime likes et citations privées, puis anonymise les publiques", async () => {
        const steps: { op: string; target: unknown; where: unknown }[] = [];
        const manager = {
            delete: jest.fn(async (target: unknown, where: unknown) => {
                steps.push({ op: "delete", target, where });
            }),
            createQueryBuilder: jest.fn(() => {
                const qb: Record<string, unknown> = {};
                let target: unknown;
                qb.update = (t: unknown) => {
                    target = t;
                    return qb;
                };
                qb.set = () => qb;
                qb.where = () => qb;
                qb.execute = async () => {
                    steps.push({ op: "detach", target, where: null });
                };
                return qb;
            }),
        };
        transactionMock.mockImplementation(async (cb) => cb(manager));

        await eraseUserAccount("user-123");

        const index = (op: string, target: unknown, where?: unknown) =>
            steps.findIndex(
                (s) =>
                    s.op === op &&
                    s.target === target &&
                    (where === undefined ||
                        JSON.stringify(s.where) === JSON.stringify(where)),
            );
        expect(
            index("delete", QuoteLike, { user: { id: "user-123" } }),
        ).not.toBe(-1);
        const privateDeleted = index("delete", Quote, {
            user: { id: "user-123" },
            isPrivate: true,
        });
        const publicDetached = index("detach", Quote);
        expect(privateDeleted).not.toBe(-1);
        expect(publicDetached).toBeGreaterThan(privateDeleted);
    });
});

// Risque : l'id d'un compte effacé survit dans les clés d'XP des autres
// lecteurs (vote utile, like de citation), table jamais purgée.
describe("eraseUserAccount — clés d'XP d'autrui", () => {
    it("retire les clés de vote et de like qui portent l'id du compte effacé", async () => {
        const deletes: { target: unknown; where: unknown }[] = [];
        const manager = {
            delete: jest.fn(async (target: unknown, where: unknown) => {
                deletes.push({ target, where });
            }),
            createQueryBuilder: jest.fn(() => {
                const qb: Record<string, unknown> = {};
                qb.update = () => qb;
                qb.set = () => qb;
                qb.where = () => qb;
                qb.execute = async () => undefined;
                return qb;
            }),
        };
        transactionMock.mockImplementation(async (cb) => cb(manager));

        await eraseUserAccount("user-123");

        const grantDeletes = deletes
            .filter((d) => d.target === XpGrant)
            .map((d) => d.where);
        expect(grantDeletes).toEqual(
            expect.arrayContaining([
                { xpKey: Like("%:voter:user-123") },
                { xpKey: Like("%:liker:user-123") },
            ]),
        );
    });
});

// Risque : les signalements envoyés par un compte effacé survivent, rattachés
// à son id ou anonymes mais avec sa précision.
describe("eraseUserAccount — signalements", () => {
    it("supprime les signalements envoyés par le compte", async () => {
        const deletes: { target: unknown; where: unknown }[] = [];
        const manager = {
            delete: jest.fn(async (target: unknown, where: unknown) => {
                deletes.push({ target, where });
            }),
            createQueryBuilder: jest.fn(() => {
                const qb: Record<string, unknown> = {};
                qb.update = () => qb;
                qb.set = () => qb;
                qb.where = () => qb;
                qb.execute = async () => undefined;
                return qb;
            }),
        };
        transactionMock.mockImplementation(async (cb) => cb(manager));

        await eraseUserAccount("user-123");

        expect(deletes).toContainEqual({
            target: Report,
            where: { reporter: { id: "user-123" } },
        });
    });
});
