import { User } from "../../../database/entities/user/user";
import { YearInReview } from "../../../database/filteredResults/yearInReview/year-in-review";
import { buildYearInReview } from "../../../services/yearInReview/year-in-review-service";
import { makeContext, makeUser } from "../../../test/factories";
import { Roles } from "../../../types/types";
import { YearInReviewResolver } from "./year-in-review-resolver";

jest.mock("../../../services/yearInReview/year-in-review-service", () => ({
    buildYearInReview: jest.fn(),
}));

const build = jest.mocked(buildYearInReview);
const me = makeUser("me");
const admin = makeUser("admin", Roles.Admin);

function owner(isLibraryPublic: boolean): User {
    const user = makeUser("owner");
    user.isLibraryPublic = isLibraryPublic;
    return user;
}

// Risque : le bilan d'une bibliothèque privée fuit (lien partagé ouvert par un
// tiers), ou un bilan est ouvert avant le 1er décembre.
describe("yearInReview", () => {
    const resolver = new YearInReviewResolver();

    beforeEach(() => {
        jest.restoreAllMocks();
        build.mockReset().mockResolvedValue(new YearInReview());
        jest.useFakeTimers().setSystemTime(new Date("2026-12-05T12:00:00Z"));
    });

    afterEach(() => jest.useRealTimers());

    it("refuse une année pas encore ouverte, sans chercher le lecteur", async () => {
        const findUser = jest.spyOn(User, "findOne");

        await expect(
            resolver.yearInReview("owner", 2027, makeContext(me)),
        ).rejects.toMatchObject({ statusCode: 404 });
        await expect(
            resolver.yearInReview("owner", 1999, makeContext(me)),
        ).rejects.toMatchObject({ statusCode: 404 });
        expect(findUser).not.toHaveBeenCalled();
    });

    it("renvoie NOT_FOUND pour un lecteur inconnu", async () => {
        jest.spyOn(User, "findOne").mockResolvedValue(null);

        await expect(
            resolver.yearInReview("ghost", 2026, makeContext(me)),
        ).rejects.toMatchObject({ statusCode: 404 });
    });

    it("refuse le bilan d'une bibliothèque privée à un visiteur et à un autre lecteur", async () => {
        jest.spyOn(User, "findOne").mockResolvedValue(owner(false));

        await expect(
            resolver.yearInReview("owner", 2026, makeContext(null)),
        ).rejects.toMatchObject({ statusCode: 403 });
        await expect(
            resolver.yearInReview("owner", 2026, makeContext(me)),
        ).rejects.toMatchObject({ statusCode: 403 });
        expect(build).not.toHaveBeenCalled();
    });

    it("montre une bibliothèque partagée à un visiteur sans compte", async () => {
        jest.spyOn(User, "findOne").mockResolvedValue(owner(true));

        await resolver.yearInReview("owner", 2026, makeContext(null));
        expect(build).toHaveBeenCalledWith("owner", 2026, null);
    });

    it("montre une bibliothèque privée à son propriétaire et à l'admin", async () => {
        const privateOwner = owner(false);
        jest.spyOn(User, "findOne").mockResolvedValue(privateOwner);

        await resolver.yearInReview("owner", 2026, makeContext(privateOwner));
        await resolver.yearInReview("owner", 2026, makeContext(admin));
        expect(build).toHaveBeenNthCalledWith(1, "owner", 2026, privateOwner);
        expect(build).toHaveBeenNthCalledWith(2, "owner", 2026, admin);
    });
});
