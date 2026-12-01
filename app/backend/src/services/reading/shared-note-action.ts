import { Book } from "../../database/entities/book/book";
import { ReadingSession } from "../../database/entities/user/reading-session";
import { User } from "../../database/entities/user/user";
import { UserActions } from "../../database/entities/user/user-actions";
import { UserActionType } from "../../types/types";

/**
 * Aligne le fil d'activité sur la session : une action `READING_NOTE_SHARED`
 * (0 XP) existe si et seulement si la note est partagée et non vide. Le texte
 * de la note n'y figure jamais. `userBookId` mène au carnet du lecteur.
 */
export async function syncSharedNoteAction(
    session: Pick<ReadingSession, "id" | "page" | "isShared" | "note">,
    user: User,
    book: Pick<Book, "id" | "title">,
    userBookId: string,
): Promise<void> {
    const where = {
        type: UserActionType.READING_NOTE_SHARED,
        targetId: session.id,
    };
    const existing = await UserActions.findOne({ where });

    if (!session.isShared || !session.note) {
        if (existing) await UserActions.delete(where);
        return;
    }

    const action = existing ?? new UserActions();
    action.user = user;
    action.type = UserActionType.READING_NOTE_SHARED;
    action.xp = 0;
    action.targetId = session.id;
    action.metadata = JSON.stringify({
        bookId: book.id,
        userBookId,
        title: book.title,
        page: session.page,
    });
    await action.save();
}
