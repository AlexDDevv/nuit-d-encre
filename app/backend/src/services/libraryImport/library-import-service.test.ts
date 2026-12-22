import { dataSource } from "../../database/config/datasource";
import { LibraryImport } from "../../database/entities/libraryImport/library-import";
import { LibraryImportRow } from "../../database/entities/libraryImport/library-import-row";
import { makeUser } from "../../test/factories";
import { LibraryImportRowState } from "../../types/library-import";
import { ReadingStatus, UserActionType } from "../../types/types";
import { checkReadingGoal } from "../gamification/reading-goal-service";
import { grantXpService } from "../grind/grant-xp-service";
import {
    completeIfDone,
    createLibraryImport,
    LIBRARY_IMPORTS_PER_DAY,
} from "./library-import-service";

jest.mock("../../database/config/datasource", () => ({
    dataSource: { transaction: jest.fn() },
}));
jest.mock("../grind/grant-xp-service", () => ({ grantXpService: jest.fn() }));
jest.mock("../gamification/reading-goal-service", () => ({
    checkReadingGoal: jest.fn(),
}));

const reader = makeUser("reader");
const input = {
    books: [
        {
            title: "Dune",
            author: "Frank Herbert",
            status: ReadingStatus.READ,
        },
    ],
    includeRatings: false,
};

// Risque : des imports lancés en rafale épuisent le quota des catalogues
// externes, partagé avec la recherche de tous les lecteurs.
describe("createLibraryImport", () => {
    const setup = (state: { running: boolean; today: number }) => {
        const manager = {
            findOne: jest.fn(),
            exists: jest.fn().mockResolvedValue(state.running),
            count: jest.fn().mockResolvedValue(state.today),
            save: jest.fn(async (entity: unknown) => entity),
        };
        (dataSource.transaction as jest.Mock).mockImplementation((run) =>
            run(manager),
        );
        return manager;
    };

    it("refuse un second import tant que le premier n'est pas fini", async () => {
        const manager = setup({ running: true, today: 1 });

        await expect(createLibraryImport(reader, input)).rejects.toMatchObject({
            statusCode: 409,
        });
        expect(manager.save).not.toHaveBeenCalled();
    });

    it("refuse au-delà de la limite quotidienne, pas avant", async () => {
        setup({ running: false, today: LIBRARY_IMPORTS_PER_DAY });
        await expect(createLibraryImport(reader, input)).rejects.toMatchObject({
            statusCode: 429,
        });

        setup({ running: false, today: LIBRARY_IMPORTS_PER_DAY - 1 });
        const created = await createLibraryImport(reader, input);
        expect(created.user).toBe(reader);
    });
});

// Risque : l'XP du forfait accordée pour un import sans effet ou inachevé, ou
// perdue si le serveur s'arrête en cours de route.
describe("completeIfDone", () => {
    const grantXp = grantXpService as jest.Mock;
    let libraryImport: LibraryImport;

    const setup = (counts: { pending: number; added: number }) => {
        jest.spyOn(LibraryImportRow, "countBy").mockImplementation(
            async (where) =>
                (where as { state: string }).state ===
                LibraryImportRowState.PENDING
                    ? counts.pending
                    : counts.added,
        );
    };

    beforeEach(() => {
        jest.restoreAllMocks();
        grantXp.mockReset().mockResolvedValue(true);
        (checkReadingGoal as jest.Mock).mockReset();
        libraryImport = Object.assign(new LibraryImport(), {
            id: "import-1",
            finishedAt: null,
        });
        jest.spyOn(LibraryImport.prototype, "save").mockImplementation(
            async function (this: LibraryImport) {
                return this;
            },
        );
    });

    it("attend qu'il ne reste aucun livre à chercher", async () => {
        setup({ pending: 1, added: 5 });

        expect(await completeIfDone(libraryImport, reader)).toBe(false);
        expect(libraryImport.finishedAt).toBeNull();
        expect(grantXp).not.toHaveBeenCalled();
    });

    it("accorde le forfait, avec la même clé d'un import à l'autre", async () => {
        setup({ pending: 0, added: 5 });
        await completeIfDone(libraryImport, reader);
        const second = Object.assign(new LibraryImport(), { id: "import-2" });
        await completeIfDone(second, reader);

        expect(libraryImport.finishedAt).toBeInstanceOf(Date);
        const [first, again] = grantXp.mock.calls;
        expect(first[1]).toBe(UserActionType.LIBRARY_IMPORTED);
        expect(first[2].xpKey).toBeTruthy();
        expect(again[2].xpKey).toBe(first[2].xpKey);
    });

    it("retient si le forfait vient d'être accordé, pour le rapport", async () => {
        setup({ pending: 0, added: 5 });
        await completeIfDone(libraryImport, reader);
        expect(libraryImport.xpGranted).toBe(true);

        grantXp.mockResolvedValue(false);
        const second = Object.assign(new LibraryImport(), { id: "import-2" });
        await completeIfDone(second, reader);
        expect(second.xpGranted).toBe(false);
    });

    it("n'accorde rien quand aucun livre n'a été ajouté", async () => {
        setup({ pending: 0, added: 0 });

        expect(await completeIfDone(libraryImport, reader)).toBe(true);
        expect(libraryImport.finishedAt).toBeInstanceOf(Date);
        expect(grantXp).not.toHaveBeenCalled();
    });

    it("reste à terminer si l'XP n'a pas pu être écrite", async () => {
        setup({ pending: 0, added: 5 });
        grantXp.mockRejectedValue(new Error("base indisponible"));

        await expect(completeIfDone(libraryImport, reader)).rejects.toThrow();
        expect(libraryImport.finishedAt).toBeNull();
    });
});
