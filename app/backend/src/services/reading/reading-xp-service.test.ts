import { UserActions } from "../../database/entities/user/user-actions";
import { grantXpService } from "../grind/grant-xp-service";
import { makeUser } from "../../test/factories";
import { UserActionType } from "../../types/types";
import { addDays } from "../../utils/paris-date";
import { grantReadingProgressXp } from "./reading-xp-service";

jest.mock("../grind/grant-xp-service", () => ({ grantXpService: jest.fn() }));

const grant = grantXpService as jest.MockedFunction<typeof grantXpService>;

// Risque : XP de régularité accordée sans progression, pour une date antidatée, ou série recalculée à tort.
describe("grantReadingProgressXp", () => {
    const user = makeUser("u1");
    const today = "2026-11-29";
    let find: jest.SpyInstance;

    beforeEach(() => {
        jest.useFakeTimers().setSystemTime(new Date("2026-11-29T12:00:00Z"));
        grant.mockReset();
        find = jest.spyOn(UserActions, "find").mockResolvedValue([]);
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it("n'accorde rien sans progression", async () => {
        const result = await grantReadingProgressXp(user, today, false);
        expect(grant).not.toHaveBeenCalled();
        expect(result).toEqual({ day: false, streak: false });
    });

    it("n'accorde rien pour une date d'avant-hier", async () => {
        await grantReadingProgressXp(user, addDays(today, -2), true);
        expect(grant).not.toHaveBeenCalled();
    });

    it("ne calcule pas la série quand le jour était déjà récompensé", async () => {
        grant.mockResolvedValueOnce(false);
        const result = await grantReadingProgressXp(user, today, true);
        expect(result).toEqual({ day: false, streak: false });
        expect(find).not.toHaveBeenCalled();
        expect(grant).toHaveBeenCalledTimes(1);
    });

    it("accorde le bonus de série au septième jour consécutif", async () => {
        const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
        find.mockResolvedValue(
            days.map((d) => ({ xpKey: `reading-day:${d}` })),
        );
        grant.mockResolvedValue(true);
        const result = await grantReadingProgressXp(user, today, true);
        expect(result).toEqual({ day: true, streak: true });
        expect(grant).toHaveBeenCalledWith(
            user,
            UserActionType.READING_STREAK,
            expect.objectContaining({ xpKey: `reading-streak:${today}` }),
        );
    });
});
