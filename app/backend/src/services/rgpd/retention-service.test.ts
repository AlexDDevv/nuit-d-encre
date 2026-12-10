import { User } from "../../database/entities/user/user";
import { makeUser } from "../../test/factories";
import { MailMessage, setMailSender } from "../mail/mail-service";
import { eraseUserAccount } from "./erasure-service";
import { LessThan } from "typeorm";
import { Report } from "../../database/entities/moderation/report";
import { activityCutoff } from "./retention-policy";
import {
    purgeInactiveAccounts,
    purgeResolvedReports,
} from "./retention-service";

jest.mock("./erasure-service", () => ({ eraseUserAccount: jest.fn() }));

const eraseMock = eraseUserAccount as jest.MockedFunction<
    typeof eraseUserAccount
>;

const NOW = new Date("2026-12-04T10:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY_MS);

const inactive = (id: string, inactivityNoticeSentAt: Date | null) =>
    Object.assign(makeUser(id), {
        email: `${id}@example.test`,
        lastSeenAt: daysAgo(365 * 4),
        inactivityNoticeSentAt,
    });

// Risque : un compte est effacé sans que son titulaire ait été prévenu.
describe("purgeInactiveAccounts", () => {
    let sent: MailMessage[];
    let update: jest.SpyInstance;

    beforeEach(() => {
        jest.restoreAllMocks();
        eraseMock.mockReset();
        sent = [];
        setMailSender({ send: async (m) => void sent.push(m) });
        update = jest.spyOn(User, "update").mockResolvedValue({} as never);
    });

    afterAll(() => setMailSender(null));

    it("prévient par email et note la date du préavis", async () => {
        jest.spyOn(User, "find").mockResolvedValue([inactive("u1", null)]);

        const result = await purgeInactiveAccounts(NOW);

        expect(sent.map((m) => m.to)).toEqual(["u1@example.test"]);
        expect(update).toHaveBeenCalledWith("u1", {
            inactivityNoticeSentAt: NOW,
        });
        expect(eraseMock).not.toHaveBeenCalled();
        expect(result).toEqual({ notified: 1, erased: 0 });
    });

    it("ne note pas le préavis quand l'email échoue, et n'efface rien", async () => {
        jest.spyOn(User, "find").mockResolvedValue([inactive("u1", null)]);
        jest.spyOn(console, "error").mockImplementation(() => undefined);
        setMailSender({
            send: async () => {
                throw new Error("Brevo down");
            },
        });

        const result = await purgeInactiveAccounts(NOW);

        expect(update).not.toHaveBeenCalled();
        expect(eraseMock).not.toHaveBeenCalled();
        expect(result).toEqual({ notified: 0, erased: 0 });
    });

    it("efface un compte prévenu depuis 30 jours, sans nouvel email", async () => {
        jest.spyOn(User, "find").mockResolvedValue([
            inactive("u1", daysAgo(30)),
        ]);

        const result = await purgeInactiveAccounts(NOW);

        expect(eraseMock).toHaveBeenCalledWith("u1");
        expect(sent).toEqual([]);
        expect(result).toEqual({ notified: 0, erased: 1 });
    });
});

// Risque : les signalements, données du signaleur, sont gardés sans limite.
describe("purgeResolvedReports", () => {
    beforeEach(() => jest.restoreAllMocks());

    it("supprime les signalements traités depuis plus de 13 mois, jamais un ouvert", async () => {
        const remove = jest
            .spyOn(Report, "delete")
            .mockResolvedValue({ raw: [], affected: 3 });

        await expect(purgeResolvedReports(NOW)).resolves.toBe(3);
        expect(remove).toHaveBeenCalledWith({
            resolvedAt: LessThan(activityCutoff(NOW)),
        });
    });
});
