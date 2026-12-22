import { isSameWork, pickEditionIsbn } from "./open-library-import";

// Risque : un livre sans ISBN rattaché à un coffret, un guide de lecture ou
// une traduction.
describe("isSameWork", () => {
    const row = { title: "A Clash of Kings", author: "George R.R. Martin" };

    it("reconnaît le livre par le titre de l'œuvre ou de son édition", () => {
        const author_name = ["George R. R. Martin"];
        expect(
            isSameWork(row, { title: "A clash of kings", author_name }),
        ).toBe(true);
        expect(
            isSameWork(row, {
                title: "Le Choc des rois",
                author_name,
                editions: { docs: [{ title: "A Clash of Kings" }] },
            }),
        ).toBe(true);
    });

    it("écarte un coffret et le même titre d'un autre auteur", () => {
        expect(
            isSameWork(row, {
                title: "A Game of Thrones / A Clash of Kings",
                author_name: ["George R. R. Martin"],
            }),
        ).toBe(false);
        expect(
            isSameWork(row, {
                title: "A Clash of Kings",
                author_name: ["SparkNotes"],
            }),
        ).toBe(false);
    });
});

describe("pickEditionIsbn", () => {
    it("saute traductions, livres audio et éditions sans ISBN", () => {
        const isbn = pickEditionIsbn({ title: "The Two Towers" }, [
            { title: "Les Deux Tours", isbn_13: ["9782266154123"] },
            {
                title: "The Two Towers",
                isbn_13: ["9781565116689"],
                physical_format: "Audio CD",
            },
            { title: "The Two Towers" },
            { title: "The two towers", isbn_13: ["9780261102361"] },
        ]);

        expect(isbn).toBe("9780261102361");
    });

    it("préfère un éditeur à une réédition autoéditée (979-8), prise à défaut", () => {
        const selfPublished = {
            title: "L'étranger",
            isbn_13: ["9798730733206"],
        };
        const gallimard = { title: "L’Étranger", isbn_13: ["9782070360024"] };
        const pick = (editions: (typeof gallimard)[]) =>
            pickEditionIsbn({ title: "L'Étranger" }, editions);

        expect(pick([selfPublished, gallimard])).toBe("9782070360024");
        expect(pick([selfPublished])).toBe("9798730733206");
    });
});
