import Cookies from "cookies";
import { User } from "../database/entities/user/user";
import { whoami } from "../services/auth-service";
import { makeContext, makeUser } from "../test/factories";
import {
    createUserResolver,
    getCurrentUser,
    requireUser,
} from "./current-user";
import { AppError } from "../middlewares/error-handler";

jest.mock("../services/auth-service");

const whoamiMock = whoami as jest.Mock;
const cookies = {} as Cookies;

// Risque : la session est relue à chaque champ (coût) ou une session invalide
// fait échouer une query publique.
describe("createUserResolver", () => {
    beforeEach(() => whoamiMock.mockReset());

    it("ne lit la session qu'une fois par requête", async () => {
        const user = makeUser("user-1");
        whoamiMock.mockResolvedValue(user);
        const getUser = createUserResolver(cookies);

        await expect(getUser()).resolves.toBe(user);
        await expect(getUser()).resolves.toBe(user);
        expect(whoamiMock).toHaveBeenCalledTimes(1);
    });

    it("renvoie null sans session valide au lieu de lever", async () => {
        whoamiMock.mockRejectedValue(new Error("No token provided"));

        await expect(createUserResolver(cookies)()).resolves.toBeNull();
    });
});

// Risque : un lecteur actif est compté comme inactif et son compte effacé, ou
// chaque requête écrit en base.
describe("createUserResolver : dernière visite", () => {
    const NOW = new Date("2026-12-04T10:00:00.000Z");
    let update: jest.SpyInstance;

    beforeEach(() => {
        whoamiMock.mockReset();
        jest.useFakeTimers().setSystemTime(NOW);
        update = jest.spyOn(User, "update").mockResolvedValue({} as never);
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it("enregistre la visite d'un compte vu il y a plus d'un jour et annule le préavis", async () => {
        const user = Object.assign(makeUser("user-1"), {
            lastSeenAt: new Date("2026-12-03T09:00:00.000Z"),
            inactivityNoticeSentAt: new Date("2026-11-20T00:00:00.000Z"),
        });
        whoamiMock.mockResolvedValue(user);

        await createUserResolver(cookies)();

        expect(update).toHaveBeenCalledWith("user-1", {
            lastSeenAt: NOW,
            inactivityNoticeSentAt: null,
        });
    });

    it("n'écrit rien pour un compte déjà vu dans la journée", async () => {
        whoamiMock.mockResolvedValue(
            Object.assign(makeUser("user-1"), {
                lastSeenAt: new Date("2026-12-04T01:00:00.000Z"),
                inactivityNoticeSentAt: null,
            }),
        );

        await createUserResolver(cookies)();

        expect(update).not.toHaveBeenCalled();
    });

    it("garde la session si l'écriture échoue", async () => {
        const user = Object.assign(makeUser("user-1"), {
            lastSeenAt: new Date("2025-01-01T00:00:00.000Z"),
        });
        whoamiMock.mockResolvedValue(user);
        update.mockRejectedValue(new Error("db down"));

        await expect(createUserResolver(cookies)()).resolves.toBe(user);
    });
});

// Risque : un visiteur passe un resolver qui exige une session.
describe("requireUser / getCurrentUser", () => {
    it("renvoie l'utilisateur de la session", async () => {
        const user = makeUser("user-1");
        await expect(requireUser(makeContext(user))).resolves.toBe(user);
        await expect(getCurrentUser(makeContext(user))).resolves.toBe(user);
    });

    it("lève un 401 pour un visiteur, getCurrentUser renvoie null", async () => {
        await expect(requireUser(makeContext(null))).rejects.toMatchObject({
            statusCode: 401,
        });
        await expect(requireUser(makeContext(null))).rejects.toBeInstanceOf(
            AppError,
        );
        await expect(getCurrentUser(makeContext(null))).resolves.toBeNull();
    });
});
