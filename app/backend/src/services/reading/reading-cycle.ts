import { UserBook } from "../../database/entities/user/user-book";
import { ReadingStatus } from "../../types/types";

/**
 * Applique à une entrée de bibliothèque les effets du changement de statut
 * sur la lecture en cours. Seule la sortie de « lu » compte :
 * - vers « en cours » ou « à lire » : une relecture s'ouvre (`readingNumber + 1`),
 *   la date de fin de la lecture précédente est conservée ;
 * - vers « en pause » ou « abandonné », ou vers n'importe quel statut quand la
 *   date de fin est celle du jour : le statut « lu » était une erreur, la date
 *   de fin est effacée, le numéro et la date de début ne changent pas.
 * Une relecture abandonnée puis reprise reste la même lecture.
 */
export function applyStatusTransition(
    userBook: UserBook,
    from: ReadingStatus,
    to: ReadingStatus,
    today: string,
): void {
    if (from === to || from !== ReadingStatus.READ) return;

    // Livre marqué « lu » le jour même : on annule une erreur de statut.
    const isSameDayCorrection = userBook.finishedAt === today;

    if (
        (to === ReadingStatus.READING || to === ReadingStatus.TO_READ) &&
        !isSameDayCorrection
    ) {
        userBook.readingNumber += 1;
        userBook.startedAt = to === ReadingStatus.READING ? today : null;
    } else {
        userBook.finishedAt = null;
    }
}
