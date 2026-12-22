import { guessCategory } from "./guess-category";

const categories = [
    "Roman",
    "Science-Fiction",
    "Fantasy",
    "Fantastique",
    "Policier",
    "Essai",
    "Autre",
].map((name) => ({ id: name, name }));

const guess = (subjects: string[], names = categories) =>
    guessCategory(subjects, names)?.name ?? null;

// Risque : un livre importé rangé dans une mauvaise catégorie, sans que rien ne
// le signale (la fiche ne paraît plus à compléter). Étiquettes relevées sur
// Open Library.
describe("guessCategory", () => {
    it("retient le genre dominant malgré une étiquette isolée d'un autre genre", () => {
        // Dune
        expect(
            guess([
                "Fiction",
                "Fiction, science fiction, general",
                "Science fiction",
                "Science-fiction",
                "American Science fiction",
                "Fantasy fiction",
                "Romans, nouvelles",
            ]),
        ).toBe("Science-Fiction");
    });

    it("ne tranche pas entre deux genres trop proches", () => {
        expect(guess(["Fantasy fiction", "Fantasy", "Science fiction"])).toBe(
            "Fantasy",
        );
        expect(
            guess([
                "Fantasy fiction",
                "Fantasy",
                "Science fiction",
                "Science-fiction",
                "Fiction, general",
            ]),
        ).toBeNull();
    });

    it("ne se rabat pas sur le genre suivant quand la catégorie du genre dominant n'existe pas", () => {
        // Astérix : bande dessinée, absente des catégories
        expect(
            guess([
                "Comic books, strips",
                "Graphic novels",
                "Cartoons and comics",
                "Fiction, general",
                "Fantasy",
            ]),
        ).toBeNull();
    });

    it("range en roman une fiction générale sans genre plus précis", () => {
        // L'Étranger
        expect(
            guess(["Philosophical Novels", "Fiction", "Fiction, general"]),
        ).toBe("Roman");
    });

    it("ne déduit rien de « Fiction » seul, que les sources donnent à tous les genres", () => {
        expect(guess(["Fiction"])).toBeNull();
    });

    it("ignore les étiquettes d'études sur un genre", () => {
        expect(
            guess([
                "Science fiction, history and criticism",
                "Fantasy in literature",
            ]),
        ).toBeNull();
    });

    it("reconnaît le nom de la catégorie sans tenir compte des accents, de la casse ni du pluriel", () => {
        const poetry = ["French poetry", "Poetry (poetic works by one author)"];
        expect(guess(poetry, [{ id: "1", name: "POESIES" }])).toBe("POESIES");
        expect(guess(poetry)).toBeNull();
    });
});
