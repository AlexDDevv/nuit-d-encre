import { useMutation } from "@apollo/client";
import {
    ADD_QUOTE,
    DELETE_QUOTE,
    TOGGLE_QUOTE_LIKE,
    UPDATE_QUOTE,
} from "@/graphql/book/quote";
import {
    CreateQuoteInput,
    Quote,
    QuoteLikeResult,
    UpdateQuoteInput,
} from "@/types/types";

// Listes de citations (fiche, « Ma lecture », profil), fil (texte de la
// citation, retiré au passage en privé) et XP du profil.
const REFRESH_AFTER_CHANGE = [
    "BookQuotes",
    "MyBookQuotes",
    "UserQuotes",
    "ActivityFeed",
    "GlobalActivityFeed",
    "GetUserProfile",
    "Whoami",
];

/** Mutations des citations : ajouter, modifier, supprimer, aimer. */
export function useQuoteMutations() {
    const options = {
        refetchQueries: REFRESH_AFTER_CHANGE,
        awaitRefetchQueries: true,
    };

    const [addMutation, { loading: isAdding }] = useMutation<
        { addQuote: Quote },
        { input: CreateQuoteInput }
    >(ADD_QUOTE, options);
    const [updateMutation, { loading: isUpdating }] = useMutation<
        { updateQuote: Quote },
        { id: string; input: UpdateQuoteInput }
    >(UPDATE_QUOTE, options);
    const [deleteMutation] = useMutation<
        { deleteQuote: boolean },
        { id: string }
    >(DELETE_QUOTE, options);
    const [likeMutation, { loading: isLiking }] = useMutation<
        { toggleQuoteLike: QuoteLikeResult },
        { quoteId: string }
    >(TOGGLE_QUOTE_LIKE);

    return {
        addQuote: async (input: CreateQuoteInput) =>
            (await addMutation({ variables: { input } })).data?.addQuote,
        updateQuote: async (id: string, input: UpdateQuoteInput) =>
            (await updateMutation({ variables: { id, input } })).data
                ?.updateQuote,
        deleteQuote: async (id: string) =>
            (await deleteMutation({ variables: { id } })).data?.deleteQuote,
        /** Met à jour le compteur dans le cache sans recharger la liste. */
        toggleLike: (quoteId: string) =>
            likeMutation({
                variables: { quoteId },
                update(cache, { data }) {
                    if (!data) return;
                    cache.modify({
                        id: cache.identify({
                            __typename: "Quote",
                            id: quoteId,
                        }),
                        fields: {
                            likeCount: () => data.toggleQuoteLike.likeCount,
                            likedByMe: () => data.toggleQuoteLike.likedByMe,
                        },
                    });
                },
            }),
        isAdding,
        isUpdating,
        isLiking,
    };
}
