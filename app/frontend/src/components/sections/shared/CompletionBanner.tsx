import Banner from "@/components/UI/Banner/Banner";
import XpPill from "@/components/UI/Banner/XpPill";
import { useXpReward } from "@/hooks/gamification/useXpReward";

/** Libellé de chaque champ que le back peut nommer (`missingFields`). */
const FIELD_LABELS: Record<string, string> = {
    summary: "le résumé",
    pageCount: "le nombre de pages",
    category: "la catégorie",
    birthDate: "la date de naissance",
    nationality: "la nationalité",
    biography: "la biographie",
    wikipediaUrl: "le lien Wikipédia",
};

const listFormat = new Intl.ListFormat("fr", { type: "conjunction" });

interface CompletionBannerProps {
    title: string;
    /** Champs à compléter, tels que le back les nomme, dans l'ordre du formulaire. */
    missingFields: string[];
    to: string;
    ariaLabel: string;
    /** Action dont le barème du back donne l'XP de la complétion. */
    rewardType: "BOOK_COMPLETED" | "AUTHOR_COMPLETED";
    /** Fin de phrase après « pour gagner +N XP ». */
    reward: string;
}

/**
 * Bandeau « fiche à compléter » des pages livre et auteur : nomme les champs
 * qui manquent et l'XP que rapporte la complétion.
 */
export default function CompletionBanner({
    title,
    missingFields,
    to,
    ariaLabel,
    rewardType,
    reward,
}: CompletionBannerProps) {
    const xp = useXpReward(rewardType);
    const labels = missingFields.map((field) => FIELD_LABELS[field] ?? field);

    return (
        <Banner
            variant="completion"
            title={title}
            action={{ label: "Compléter", to, ariaLabel, xp }}
        >
            {labels.length > 0 && (
                <>À compléter : {listFormat.format(labels)}. </>
            )}
            {xp !== undefined ? (
                <>
                    Complète-les pour gagner <XpPill amount={xp} /> {reward}
                </>
            ) : (
                <>Complète-les {reward}</>
            )}
        </Banner>
    );
}
