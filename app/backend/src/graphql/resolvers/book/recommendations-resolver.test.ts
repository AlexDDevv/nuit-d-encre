import { Book } from "../../../database/entities/book/book";
import { makeBook, makeCategory, makeContext } from "../../../test/factories";
import { RecommendationsResolver } from "./recommendations-resolver";

/** QueryBuilder factice : chaque méthode se chaîne, la lecture renvoie `rows`. */
function fakeQueryBuilder(rows: unknown[]) {
    const builder: Record<string, unknown> = new Proxy(
        {},
        {
            get: (_target, prop) => {
                if (prop === "then") return undefined;
                if (prop === "getMany" || prop === "getRawMany")
                    return () => Promise.resolve(rows);
                return () => builder;
            },
        },
    );
    return builder;
}

// Risque : rapprocher des livres sur « Autre », fourre-tout des imports.
describe("RecommendationsResolver.similarBooks", () => {
    const resolver = new RecommendationsResolver();

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.spyOn(Book, "createQueryBuilder").mockReturnValue(
            fakeQueryBuilder([
                makeBook({ id: "other-book" }),
            ]) as unknown as ReturnType<typeof Book.createQueryBuilder>,
        );
    });

    it("renvoie une liste vide pour un livre en « Autre »", async () => {
        jest.spyOn(Book, "findOne").mockResolvedValue(
            makeBook({ category: makeCategory("Autre") }),
        );

        await expect(
            resolver.similarBooks("book-1", 12, makeContext(null)),
        ).resolves.toEqual([]);
    });
});

// Risque : exposer les goûts des abonnements à un visiteur.
describe("RecommendationsResolver.likedByFollowing", () => {
    it("refuse un visiteur", async () => {
        await expect(
            new RecommendationsResolver().likedByFollowing(
                12,
                makeContext(null),
            ),
        ).rejects.toMatchObject({ statusCode: 401 });
    });
});
