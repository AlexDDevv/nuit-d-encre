import { checkHealth } from "./health";

// Risque : le health check répond « ok » alors que la base est injoignable
// ou bloquée ; Docker garde alors en service un back qui ne sert plus rien.
describe("checkHealth", () => {
    afterEach(() => jest.useRealTimers());

    it("répond 200 quand la base répond", async () => {
        const report = await checkHealth(() =>
            Promise.resolve([{ "?column?": 1 }]),
        );
        expect(report).toEqual({ statusCode: 200, body: { status: "ok" } });
    });

    it("répond 503 quand la base est en erreur", async () => {
        const report = await checkHealth(() =>
            Promise.reject(new Error("connect ECONNREFUSED")),
        );
        expect(report).toEqual({
            statusCode: 503,
            body: { status: "unavailable" },
        });
    });

    it("répond 503 quand la base ne répond pas à temps", async () => {
        jest.useFakeTimers();
        const pending = checkHealth(() => new Promise(() => {}), 2000);
        jest.advanceTimersByTime(2000);
        expect(await pending).toEqual({
            statusCode: 503,
            body: { status: "unavailable" },
        });
    });
});
