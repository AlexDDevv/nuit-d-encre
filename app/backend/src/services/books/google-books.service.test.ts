import { GoogleBooksService } from "./google-books.service";

const DAY = 24 * 60 * 60 * 1000;

function okResponse(): Response {
    return new Response(JSON.stringify({ items: [] }), { status: 200 });
}

// Risque : le quota quotidien de Google Books est épuisé (recherches,
// aperçus, imports confondus), ou l'API est martelée après avoir répondu
// « quota dépassé ».
describe("GoogleBooksService (budget d'appels)", () => {
    let now = 0;
    let fetchSpy: jest.SpyInstance;

    beforeEach(() => {
        now = 0;
        fetchSpy = jest.spyOn(global, "fetch").mockResolvedValue(okResponse());
        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => jest.restoreAllMocks());

    function service(dailyLimit = 2) {
        return new GoogleBooksService({ dailyLimit, now: () => now });
    }

    it("n'appelle plus Google Books une fois le budget du jour épuisé, tous usages confondus", async () => {
        const gb = service(2);
        const signal = new AbortController().signal;
        await gb.search("hugo", 10, signal);
        await gb.findByIsbn("9782070368228");
        await gb.search("verne", 10, signal);

        expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("rouvre le budget le lendemain", async () => {
        const gb = service(1);
        const signal = new AbortController().signal;
        await gb.search("hugo", 10, signal);
        now += DAY;
        await gb.search("hugo", 10, signal);

        expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("cesse d'appeler après un « quota dépassé » (429) de Google", async () => {
        fetchSpy.mockResolvedValueOnce(new Response("{}", { status: 429 }));
        const gb = service(100);
        const signal = new AbortController().signal;
        await gb.search("hugo", 10, signal);
        await gb.search("verne", 10, signal);

        expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
});
