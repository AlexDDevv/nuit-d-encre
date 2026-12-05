import { Link } from "react-router-dom";
import { LuSparkles } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import {
    featuredReviewYear,
    latestReviewYear,
    voice,
    yearInReviewPath,
} from "@/lib/yearInReview";
import { YearInReviewSubject } from "@/types/types";
import { Card } from "./ProfileUI";

type YearInReviewCardProps = Pick<
    YearInReviewSubject,
    "id" | "userName" | "isOwner" | "isLibraryPublic"
> & {
    /** Inscription du lecteur : pas de bilan d'une année antérieure. */
    createdAt?: string;
};

/**
 * Entrée du bilan sur le profil, pour qui peut voir la bibliothèque : carte
 * mise en avant en décembre et en janvier, simple lien le reste de l'année.
 */
export default function YearInReviewCard({
    id,
    userName,
    isOwner,
    isLibraryPublic,
    createdAt,
}: YearInReviewCardProps) {
    if (!isOwner && !isLibraryPublic) return null;

    const featured = featuredReviewYear();
    const year = featured ?? latestReviewYear();
    const joined = createdAt ? new Date(createdAt).getFullYear() : null;
    if (joined !== null && joined > year) return null;

    const subject = { isOwner };
    const path = yearInReviewPath(id, year);

    if (featured === null) {
        return (
            <Link
                to={path}
                className="font-quote text-gold-muted self-center text-lg italic underline-offset-4 hover:underline"
            >
                {voice(
                    subject,
                    `Revoir votre bilan de lecture ${year}`,
                    `Voir le bilan de lecture ${year} de ${userName}`,
                )}
            </Link>
        );
    }

    return (
        <Card
            glow={false}
            className="candle-vignette border-primary/40 flex flex-col gap-5 overflow-hidden p-6 md:flex-row md:items-center md:justify-between md:p-7"
        >
            <div className="flex items-center gap-5">
                <span className="font-quote digit-emboss text-6xl tabular-nums leading-none md:text-7xl">
                    {year}
                </span>
                <div>
                    <h2 className="font-quote text-foreground text-2xl leading-tight">
                        {voice(
                            subject,
                            "Votre année de lecture vous attend",
                            `L'année de lecture de ${userName}`,
                        )}
                    </h2>
                    <p className="text-muted-foreground mt-1">
                        Livres refermés, mois les plus fournis, rayons et plumes
                        de prédilection.
                    </p>
                </div>
            </div>
            <Button
                to={path}
                variant="primary"
                size="lg"
                leftIcon={<LuSparkles size={18} />}
                className="shrink-0"
            >
                Ouvrir le bilan
            </Button>
        </Card>
    );
}
