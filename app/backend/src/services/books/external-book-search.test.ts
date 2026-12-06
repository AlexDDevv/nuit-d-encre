import { BookSearchResult } from "../../graphql/types/book-search-result";
import {
    ExternalBookSearch,
    ExternalSource,
    excludeKnownBooks,
    isbnAwareSource,
    mergeExternalResults,
} from "./external-book-search";

function book(
    isbn13: string,
    title = `Titre ${isbn13}`,
    author = "Auteur",
): BookSearchResult {
    return { isbn13, title, author, isInDatabase: false };
}

// Risque : la même œuvre apparaît plusieurs fois (deux sources, plusieurs
// éditions) ou un livre déjà en base est proposé à l'import.
describe("mergeExternalResults", () => {
    it("alterne les sources pour que chacune soit représentée en tête", () => {
        const merged = mergeExternalResults([
            [book("1"), book("2")],
            [book("3"), book("4")],
        ]);
        expect(merged.map((b) => b.isbn13)).toEqual(["1", "3", "2", "4"]);
    });

    it("écarte une autre édition de la même œuvre (même titre et auteur, accents et casse compris)", () => {
        const merged = mergeExternalResults([
            [book("1", "Les Misérables", "Victor Hugo")],
            [
                book("2", "les miserables", "victor hugo"),
                book("1", "Autre titre"),
            ],
        ]);
        expect(merged.map((b) => b.isbn13)).toEqual(["1"]);
    });

    it("place les éditions françaises en tête et les garde face à une autre édition de la même œuvre", () => {
        const fr = (b: BookSearchResult) => ({ ...b, language: "fr" });
        const merged = mergeExternalResults([
            [book("1", "Les Misérables", "Victor Hugo"), book("2")],
            [fr(book("3")), fr(book("4", "Les Misérables", "Victor Hugo"))],
        ]);
        expect(merged.map((b) => b.isbn13)).toEqual(["3", "4", "2"]);
    });
});

describe("excludeKnownBooks", () => {
    it("retire un livre déjà en base, par ISBN ou par titre et auteur", () => {
        const results = [
            book("1"),
            book("2", "Les Misérables", "Victor Hugo"),
            book("3"),
        ];
        const kept = excludeKnownBooks(results, [
            book("1"),
            book("9", "LES MISÉRABLES", "Victor  Hugo"),
        ]);
        expect(kept.map((b) => b.isbn13)).toEqual(["3"]);
    });

    it("ignore la ponctuation du titre (« Notre-Dame » vaut « Notre Dame »)", () => {
        const kept = excludeKnownBooks(
            [book("1", "Notre Dame de Paris", "Victor Hugo")],
            [book("9", "Notre-Dame de Paris", "Victor Hugo")],
        );
        expect(kept).toEqual([]);
    });
});

// Risque : un utilisateur épuise le quota des API externes en relançant des
// recherches, ou une panne passagère reste en cache et masque les résultats.
describe("ExternalBookSearch", () => {
    function setup(options: { allow?: boolean; results?: BookSearchResult[] }) {
        let now = 0;
        const calls: string[] = [];
        const source: ExternalSource = async (query) => {
            calls.push(query);
            return options.results ?? [book("1")];
        };
        const allowed: string[] = [];
        const search = new ExternalBookSearch({
            sources: [source],
            allow: (ip) => {
                allowed.push(ip);
                return options.allow ?? true;
            },
            now: () => now,
            ttlMs: 1000,
            maxEntries: 2,
        });
        return {
            search,
            calls,
            allowed,
            advance: (ms: number) => (now += ms),
        };
    }

    it("sert une requête déjà faite depuis le cache, sans appel externe ni budget consommé", async () => {
        const { search, calls, allowed } = setup({});
        await search.search("Victor Hugo", "ip-a");
        const second = await search.search("  victor   HUGO ", "ip-b");

        expect(second.map((b) => b.isbn13)).toEqual(["1"]);
        expect(calls).toHaveLength(1);
        expect(allowed).toEqual(["ip-a"]);
    });

    it("n'appelle aucune source une fois le budget épuisé", async () => {
        const { search, calls } = setup({ allow: false });
        expect(await search.search("Hugo", "ip")).toEqual([]);
        expect(calls).toHaveLength(0);
    });

    it("rappelle les sources une fois l'entrée expirée", async () => {
        const { search, calls, advance } = setup({});
        await search.search("Hugo", "ip");
        advance(1001);
        await search.search("Hugo", "ip");
        expect(calls).toHaveLength(2);
    });

    it("ne met pas en cache une réponse vide (panne ou délai dépassé)", async () => {
        const { search, calls } = setup({ results: [] });
        await search.search("Hugo", "ip");
        await search.search("Hugo", "ip");
        expect(calls).toHaveLength(2);
    });

    it("évince la plus ancienne entrée au-delà de la capacité", async () => {
        const { search, calls } = setup({});
        await search.search("un", "ip");
        await search.search("deux", "ip");
        await search.search("trois", "ip");
        await search.search("un", "ip");
        expect(calls).toEqual(["un", "deux", "trois", "un"]);
    });
});

// Risque : un livre cherché par son ISBN (EAN) n'est pas trouvé, la recherche
// plein texte des catalogues ne retrouvant pas un numéro de façon fiable.
describe("isbnAwareSource", () => {
    const signal = new AbortController().signal;
    const catalogue = (found: BookSearchResult | null) => ({
        search: jest.fn(async () => [] as BookSearchResult[]),
        findByIsbn: jest.fn(async () => found),
    });

    it("cherche un ISBN-13 complet par recherche exacte sur l'ISBN", async () => {
        const target = book("9782290364307", "L'empire du vampire");
        const source = isbnAwareSource(catalogue(target));

        expect(await source("978-2-290-36430-7", 10, signal)).toEqual([target]);
    });

    it("convertit un ISBN-10 avant la recherche exacte", async () => {
        const target = book("9782070368228");
        const cat = catalogue(target);

        await isbnAwareSource(cat)("2070368223", 10, signal);

        expect(cat.findByIsbn).toHaveBeenCalledWith("9782070368228");
    });

    it("garde la recherche plein texte pour un titre", async () => {
        const target = book("9782290364307", "L'empire du vampire");
        const cat = {
            search: jest.fn(async () => [target]),
            findByIsbn: jest.fn(async () => null),
        };

        expect(
            await isbnAwareSource(cat)("empire du vampire", 10, signal),
        ).toEqual([target]);
    });
});
