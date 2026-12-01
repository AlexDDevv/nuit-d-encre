import { useMutation } from "@apollo/client";
import {
    ADD_READING_SESSION,
    DELETE_READING_SESSION,
    UPDATE_READING_SESSION,
} from "@/graphql/user/readingSession";
import {
    AddReadingSessionInput,
    ReadingSession,
    UpdateReadingSessionInput,
} from "@/types/types";

// Page, statut et compteur de notes de la bibliothèque et de la fiche livre
// (une séance fait passer un livre « à lire » en « en cours ») ;
// l'XP du jour et de la série font bouger le niveau du profil.
const REFRESH_AFTER_CHANGE = [
    "UserBooks",
    "UserBook",
    "UserBookStatusCounts",
    "Book",
    "ReadingSessions",
    "GetUserProfile",
    "Whoami",
];

/** Mutations du carnet de lecture : ajouter, modifier, supprimer une séance. */
export function useReadingSessionMutations() {
    const options = {
        refetchQueries: REFRESH_AFTER_CHANGE,
        awaitRefetchQueries: true,
    };

    const [addMutation, { loading: isAdding }] = useMutation<
        { addReadingSession: ReadingSession },
        { data: AddReadingSessionInput }
    >(ADD_READING_SESSION, options);
    const [updateMutation, { loading: isUpdating }] = useMutation<
        { updateReadingSession: ReadingSession },
        { data: UpdateReadingSessionInput }
    >(UPDATE_READING_SESSION, options);
    const [deleteMutation, { loading: isDeleting }] = useMutation<
        { deleteReadingSession: boolean },
        { id: string }
    >(DELETE_READING_SESSION, options);

    return {
        addReadingSession: async (data: AddReadingSessionInput) =>
            (await addMutation({ variables: { data } })).data
                ?.addReadingSession,
        updateReadingSession: async (data: UpdateReadingSessionInput) =>
            (await updateMutation({ variables: { data } })).data
                ?.updateReadingSession,
        deleteReadingSession: async (id: string) =>
            (await deleteMutation({ variables: { id } })).data
                ?.deleteReadingSession,
        isAdding,
        isUpdating,
        isDeleting,
    };
}
