import { pickDominantCategory } from "./dominant-category";

// Risque : un auteur rapproché d'autres sur « Autre » ou sur une catégorie tirée au hasard.
describe("pickDominantCategory", () => {
    it("retient la catégorie la plus fréquente", () => {
        expect(
            pickDominantCategory([
                { categoryId: "a", name: "Roman", count: 1 },
                { categoryId: "b", name: "Fantasy", count: 3 },
            ]),
        ).toBe("b");
    });

    it("ignore « Autre » même majoritaire", () => {
        expect(
            pickDominantCategory([
                { categoryId: "x", name: "Autre", count: 5 },
                { categoryId: "a", name: "Roman", count: 1 },
            ]),
        ).toBe("a");
    });

    it("départage une égalité par le nom", () => {
        expect(
            pickDominantCategory([
                { categoryId: "p", name: "Policier", count: 2 },
                { categoryId: "f", name: "Fantasy", count: 2 },
            ]),
        ).toBe("f");
    });

    it("renvoie null sans catégorie utilisable", () => {
        expect(
            pickDominantCategory([
                { categoryId: "x", name: "Autre", count: 2 },
            ]),
        ).toBeNull();
        expect(pickDominantCategory([])).toBeNull();
    });
});
