import { PinoTypeOrmLogger } from "./typeorm-logger";

const makeLog = () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
});

const QUERY = 'SELECT * FROM "user" WHERE "email" = $1';
const PARAMS = ["lectrice@example.fr"];

// Risque : une requête SQL en échec écrit ses paramètres (emails, textes
// saisis) en clair dans les logs de production.
describe("PinoTypeOrmLogger", () => {
    it("n'écrit jamais les paramètres d'une requête en échec en production", () => {
        const log = makeLog();
        new PinoTypeOrmLogger(log, true).logQueryError(
            new Error("duplicate key"),
            QUERY,
            PARAMS,
        );
        expect(log.error).toHaveBeenCalledTimes(1);
        expect(JSON.stringify(log.error.mock.calls[0])).not.toContain(
            "lectrice@example.fr",
        );
        expect(JSON.stringify(log.error.mock.calls[0])).toContain(
            '\\"email\\" = $1',
        );
    });

    it("garde les paramètres en développement pour le débogage", () => {
        const log = makeLog();
        new PinoTypeOrmLogger(log, false).logQueryError(
            new Error("duplicate key"),
            QUERY,
            PARAMS,
        );
        expect(JSON.stringify(log.error.mock.calls[0])).toContain(
            "lectrice@example.fr",
        );
    });

    it("n'écrit pas non plus les paramètres d'une requête lente en production", () => {
        const log = makeLog();
        new PinoTypeOrmLogger(log, true).logQuerySlow(1500, QUERY, PARAMS);
        expect(log.warn).toHaveBeenCalledTimes(1);
        expect(JSON.stringify(log.warn.mock.calls[0])).not.toContain(
            "lectrice@example.fr",
        );
    });
});
