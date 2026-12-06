import { Link } from "react-router-dom";
import Banner from "@/components/UI/Banner/Banner";
import {
    featuredReviewYear,
    latestReviewYear,
    voice,
    yearInReviewPath,
} from "@/lib/yearInReview";
import { YearInReviewSubject } from "@/types/types";

type YearInReviewEntryProps = Pick<
    YearInReviewSubject,
    "id" | "userName" | "isOwner" | "isLibraryPublic"
> & {
    /** Inscription du lecteur : pas de bilan d'une année antérieure. */
    createdAt?: string;
};

/**
 * Bilan à proposer sur le profil, pour qui peut voir la bibliothèque :
 * `featured` en décembre et en janvier, `null` si le lecteur n'en a pas.
 */
function reviewEntry({
    id,
    isOwner,
    isLibraryPublic,
    createdAt,
}: YearInReviewEntryProps) {
    if (!isOwner && !isLibraryPublic) return null;

    const featured = featuredReviewYear();
    const year = featured ?? latestReviewYear();
    const joined = createdAt ? new Date(createdAt).getFullYear() : null;
    if (joined !== null && joined > year) return null;

    return {
        year,
        featured: featured !== null,
        path: yearInReviewPath(id, year),
    };
}

/** Bandeau du bilan, en haut du profil, en décembre et en janvier. */
export function YearInReviewBanner(props: YearInReviewEntryProps) {
    const entry = reviewEntry(props);
    if (!entry?.featured) return null;

    const subject = { isOwner: props.isOwner };
    return (
        <Banner
            variant="celebration"
            eyebrow={`Bilan ${entry.year}`}
            title={voice(
                subject,
                `Votre année de lecture ${entry.year} vous attend`,
                `L'année de lecture ${entry.year} de ${props.userName}`,
            )}
            action={{
                label: "Ouvrir le bilan",
                to: entry.path,
                ariaLabel: `Ouvrir le bilan de lecture ${entry.year}`,
            }}
        >
            Livres refermés, mois les plus fournis, rayons et plumes de
            prédilection.
        </Banner>
    );
}

/** Lien discret vers le dernier bilan, le reste de l'année. */
export function YearInReviewLink(props: YearInReviewEntryProps) {
    const entry = reviewEntry(props);
    if (!entry || entry.featured) return null;

    return (
        <Link
            to={entry.path}
            className="font-quote text-gold-muted self-center text-lg italic underline-offset-4 hover:underline"
        >
            {voice(
                { isOwner: props.isOwner },
                `Revoir votre bilan de lecture ${entry.year}`,
                `Voir le bilan de lecture ${entry.year} de ${props.userName}`,
            )}
        </Link>
    );
}
