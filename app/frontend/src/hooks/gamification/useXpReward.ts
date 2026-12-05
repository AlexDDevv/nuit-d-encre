import { useQuery } from "@apollo/client";
import { GET_XP_REWARDS } from "@/graphql/user/xpRewards";
import { UserActionType } from "@/types/types";

/**
 * XP que rapporte une action, lue dans le barème du back (une requête, mise
 * en cache) ; `undefined` le temps du chargement.
 */
export function useXpReward(type: UserActionType): number | undefined {
    const { data } = useQuery<{ xpRewards: { type: string; xp: number }[] }>(
        // Barème fixe, déjà servi avec la fiche livre ou auteur.
        GET_XP_REWARDS,
        { fetchPolicy: "cache-first" },
    );
    return data?.xpRewards.find((reward) => reward.type === type)?.xp;
}
