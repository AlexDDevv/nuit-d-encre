import { gql } from "@apollo/client";

/** Barème d'XP par action, servi par le back (`ActionXPMap`). */
export const GET_XP_REWARDS = gql`
    query XpRewards {
        xpRewards {
            type
            xp
        }
    }
`;
