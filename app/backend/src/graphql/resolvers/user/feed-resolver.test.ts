import { ReadingSession } from "../../../database/entities/user/reading-session";
import { UserActions } from "../../../database/entities/user/user-actions";
import { UserActionType } from "../../../types/types";
import { makeContext, makeUser } from "../../../test/factories";
import { FeedResolver } from "./feed-resolver";

function action(type: UserActionType, targetId: string, id = targetId) {
    const a = new UserActions();
    a.id = id;
    a.type = type;
    a.targetId = targetId;
    a.createdAt = new Date("2026-11-30T10:00:00Z");
    a.user = makeUser("author");
    return a;
}

function stubActions(actions: UserActions[]) {
    const qb: Record<string, jest.Mock> = {};
    for (const m of [
        "innerJoinAndSelect",
        "innerJoin",
        "orderBy",
        "take",
        "skip",
        "andWhere",
        "where",
        "leftJoin",
    ]) {
        qb[m] = jest.fn().mockReturnValue(qb);
    }
    qb.getMany = jest.fn().mockResolvedValue(actions);
    jest.spyOn(UserActions, "createQueryBuilder").mockReturnValue(qb as never);
}

function session(id: string, isShared: boolean, note: string | null) {
    const s = new ReadingSession();
    s.id = id;
    s.isShared = isShared;
    s.note = note;
    return s;
}

// Risque : le texte d'une note départagée ou d'une bibliothèque privée apparaît dans le fil.
describe("globalActivityFeed : notes partagées", () => {
    const resolver = new FeedResolver();
    const ctx = makeContext(makeUser("viewer"));

    afterEach(() => jest.restoreAllMocks());

    it("pose le texte d'une note encore partagée", async () => {
        stubActions([action(UserActionType.READING_NOTE_SHARED, "s1")]);
        jest.spyOn(ReadingSession, "find").mockResolvedValue([
            session("s1", true, "Beau passage"),
        ]);

        const feed = await resolver.globalActivityFeed(20, ctx);

        expect(feed).toHaveLength(1);
        expect(feed[0].note).toBe("Beau passage");
    });

    it("retire l'entrée dont la note n'est plus partagée, vide ou supprimée", async () => {
        stubActions([
            action(UserActionType.READING_NOTE_SHARED, "s1"),
            action(UserActionType.READING_NOTE_SHARED, "s2"),
            action(UserActionType.READING_NOTE_SHARED, "s3"),
            action(UserActionType.BOOK_FINISHED, "b1"),
        ]);
        jest.spyOn(ReadingSession, "find").mockResolvedValue([
            session("s1", false, "Secret"),
            session("s2", true, null),
        ]);

        const feed = await resolver.globalActivityFeed(20, ctx);

        expect(feed.map((e) => e.type)).toEqual([UserActionType.BOOK_FINISHED]);
        expect(JSON.stringify(feed)).not.toContain("Secret");
    });

    it("n'interroge pas les sessions sans note partagée", async () => {
        stubActions([action(UserActionType.BOOK_FINISHED, "b1")]);
        const find = jest.spyOn(ReadingSession, "find");

        const feed = await resolver.globalActivityFeed(20, ctx);

        expect(feed).toHaveLength(1);
        expect(find).not.toHaveBeenCalled();
    });
});
