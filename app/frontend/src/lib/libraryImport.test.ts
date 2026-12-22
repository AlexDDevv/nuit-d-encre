import { describe, expect, it } from "vitest";
import { GoodreadsBook, LibraryImportProgress } from "@/types/types";
import {
    fileRefusal,
    importOutcome,
    launchedLabel,
    LIBRARY_IMPORT_MAX_BOOKS,
    summarizeDraft,
} from "./libraryImport";

const book = (overrides: Partial<GoodreadsBook> = {}): GoodreadsBook => ({
    title: "Dune",
    author: "Frank Herbert",
    isbn13: null,
    status: "READ",
    finishedAt: "2024-03-09",
    rating: null,
    pageCount: null,
    publisher: null,
    publishedYear: null,
    ...overrides,
});

const parsed = (count: number) => ({
    books: Array.from({ length: count }, () => book()),
    unreadableCount: 0,
});

// Risque : un fichier hors limite part au serveur, ou un export de 2 000
// livres pile est refusé.
describe("fileRefusal", () => {
    it("accepte jusqu'à la limite du serveur, elle comprise", () => {
        expect(fileRefusal(parsed(LIBRARY_IMPORT_MAX_BOOKS))).toBeNull();
        expect(fileRefusal(parsed(LIBRARY_IMPORT_MAX_BOOKS + 1))).toEqual({
            reason: "tooMany",
            count: LIBRARY_IMPORT_MAX_BOOKS + 1,
        });
    });

    it("distingue un autre fichier d'un export sans livre", () => {
        expect(fileRefusal(null)).toEqual({ reason: "foreign" });
        expect(fileRefusal(parsed(0))).toEqual({ reason: "empty" });
    });
});

// Risque : l'aperçu annonce un mauvais nombre de notes publiées, sur lequel
// le lecteur décide de les reprendre ou non.
describe("summarizeDraft", () => {
    it("compte les statuts, les livres notés et les lus sans date", () => {
        const summary = summarizeDraft([
            book({ rating: 5 }),
            book({ finishedAt: null, rating: 3 }),
            book({ status: "TO_READ", finishedAt: null }),
        ]);

        expect(summary.byStatus).toMatchObject({ READ: 2, TO_READ: 1 });
        expect(summary.rated).toBe(2);
        expect(summary.undatedRead).toBe(1);
    });
});

// Risque : le rapport annonce « tous vos livres sont rangés » alors qu'il en
// manque, ou « aucun livre retrouvé » alors qu'ils étaient déjà là.
describe("importOutcome", () => {
    it.each<[string, number, number, number]>([
        ["allFound", 13, 0, 0],
        ["allFound", 10, 3, 0],
        ["someMissing", 43, 0, 3],
        ["nothingNew", 0, 13, 0],
        ["nothingNewSomeMissing", 0, 2, 3],
        ["nothingFound", 0, 0, 4],
    ])("%s : %i ajoutés, %i déjà là, %i introuvables", (outcome, ...counts) => {
        const [added, alreadyThere, notFound] = counts;
        const progress: LibraryImportProgress = {
            total: added + alreadyThere + notFound,
            pending: 0,
            added,
            alreadyThere,
            notFound,
        };
        expect(importOutcome(progress)).toBe(outcome);
    });
});

// Risque : un import lancé la veille au soir s'affiche « aujourd'hui ».
describe("launchedLabel", () => {
    it("compte en jours du calendrier, pas en tranches de 24 heures", () => {
        const now = new Date(2026, 11, 22, 9, 0);
        const at = (day: number, hour: number, minute: number) =>
            launchedLabel(
                new Date(2026, 11, day, hour, minute).toISOString(),
                now,
            );

        expect(at(22, 0, 5)).toBe("Lancé aujourd'hui à 0 h 05");
        expect(at(21, 21, 40)).toBe("Lancé hier à 21 h 40");
        expect(at(20, 13, 0)).toBe("Lancé le 20 décembre à 13 h 00");
    });
});
