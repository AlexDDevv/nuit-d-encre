import { UserBook } from "../../database/entities/user/user-book";
import { ReadingStatus } from "../../types/types";
import { applyStatusTransition } from "./reading-cycle";

const TODAY = "2026-11-30";

function makeUserBook(finishedAt: string | null): UserBook {
    const userBook = new UserBook();
    userBook.readingNumber = 1;
    userBook.startedAt = "2026-01-02";
    userBook.finishedAt = finishedAt;
    return userBook;
}

// Risque : les notes d'une relecture se mêlent à la 1re lecture, ou une lecture terminée disparaît du défi.
describe("applyStatusTransition", () => {
    it("ouvre une relecture datée du jour quand un livre lu repasse en cours", () => {
        const ub = makeUserBook("2026-03-01");
        applyStatusTransition(
            ub,
            ReadingStatus.READ,
            ReadingStatus.READING,
            TODAY,
        );
        expect(ub.readingNumber).toBe(2);
        expect(ub.startedAt).toBe(TODAY);
        expect(ub.finishedAt).toBe("2026-03-01");
    });

    it("ouvre une relecture sans date de début quand un livre lu repasse à lire", () => {
        const ub = makeUserBook("2026-03-01");
        applyStatusTransition(
            ub,
            ReadingStatus.READ,
            ReadingStatus.TO_READ,
            TODAY,
        );
        expect(ub.readingNumber).toBe(2);
        expect(ub.startedAt).toBeNull();
        expect(ub.finishedAt).toBe("2026-03-01");
    });

    it("traite « lu » puis abandonné comme une correction : la date de fin disparaît", () => {
        const ub = makeUserBook("2026-03-01");
        applyStatusTransition(
            ub,
            ReadingStatus.READ,
            ReadingStatus.ABANDONED,
            TODAY,
        );
        expect(ub.readingNumber).toBe(1);
        expect(ub.finishedAt).toBeNull();
    });

    it("traite « lu » le jour même puis en cours comme une correction, pas une relecture", () => {
        const ub = makeUserBook(TODAY);
        applyStatusTransition(
            ub,
            ReadingStatus.READ,
            ReadingStatus.READING,
            TODAY,
        );
        expect(ub.readingNumber).toBe(1);
        expect(ub.startedAt).toBe("2026-01-02");
        expect(ub.finishedAt).toBeNull();
    });

    it("ne change rien quand une relecture abandonnée est reprise", () => {
        const ub = makeUserBook("2026-03-01");
        ub.readingNumber = 2;
        applyStatusTransition(
            ub,
            ReadingStatus.ABANDONED,
            ReadingStatus.READING,
            TODAY,
        );
        expect(ub.readingNumber).toBe(2);
        expect(ub.startedAt).toBe("2026-01-02");
        expect(ub.finishedAt).toBe("2026-03-01");
    });
});
