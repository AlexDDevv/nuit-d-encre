import { Link } from "react-router-dom";
import { LuChevronRight, LuSparkles } from "react-icons/lu";
import Banner from "@/components/UI/Banner/Banner";
import {
    archivedReviewYears,
    featuredReviewYear,
    ofReader,
    reviewLinkLabel,
    voice,
    yearInReviewPath,
} from "@/lib/yearInReview";
import { SectionHeading } from "./ProfileUI";
import { YearInReviewSubject } from "@/types/types";

type YearInReviewEntryProps = Pick<
    YearInReviewSubject,
    "id" | "userName" | "isOwner" | "isLibraryPublic"
> & {
    /** Inscription du lecteur : pas de bilan d'une année antérieure. */
    createdAt?: string;
};

/** Le bilan se voit comme la bibliothèque : le lecteur, ou tous si partagée. */
const canSeeReview = ({ isOwner, isLibraryPublic }: YearInReviewEntryProps) =>
    isOwner || isLibraryPublic;

/** Bandeau du bilan, en haut du profil, en décembre et en janvier. */
export function YearInReviewBanner(props: YearInReviewEntryProps) {
    const year = featuredReviewYear();
    if (year === null || !canSeeReview(props)) return null;
    if (!archivedReviewYears(props.createdAt).includes(year)) return null;

    return (
        <Banner
            variant="celebration"
            eyebrow={`Bilan ${year}`}
            title={voice(
                props,
                `Votre année de lecture ${year} vous attend`,
                `L'année de lecture ${year} ${ofReader(props.userName)}`,
            )}
            action={{
                label: voice(props, "Ouvrir mon bilan", "Ouvrir le bilan"),
                to: yearInReviewPath(props.id, year),
                ariaLabel: `Ouvrir le bilan de lecture ${year}`,
            }}
        >
            Livres refermés, mois les plus fournis, rayons et plumes de
            prédilection.
        </Banner>
    );
}

/** Section des bilans archivés, le reste de l'année : un lien par année. */
export function YearInReviewLink(props: YearInReviewEntryProps) {
    if (featuredReviewYear() !== null || !canSeeReview(props)) return null;
    const years = archivedReviewYears(props.createdAt);
    if (years.length === 0) return null;

    return (
        <section aria-labelledby="bilans-de-lecture">
            <SectionHeading icon={LuSparkles} headingId="bilans-de-lecture">
                Bilans de lecture
            </SectionHeading>
            <ul>
                {years.map((year) => (
                    <li key={year}>
                        <Link
                            to={yearInReviewPath(props.id, year)}
                            className="border-hairline font-quote text-foreground hover:text-primary flex min-h-11 items-center justify-between gap-3 border-t border-dashed text-xl transition-colors"
                        >
                            {reviewLinkLabel(props, year)}
                            <LuChevronRight
                                size={18}
                                className="text-gold-muted"
                                aria-hidden="true"
                            />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
