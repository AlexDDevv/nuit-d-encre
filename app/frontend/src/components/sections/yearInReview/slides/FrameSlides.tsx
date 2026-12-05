import { LuLibrary } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import { voice } from "@/lib/yearInReview";
import { SlideProps } from "@/types/types";
import { SlideFrame } from "../SlideParts";

/** Ouverture : le lecteur et l'année, et la manière d'avancer. */
export function OpeningSlide({ review, subject }: SlideProps) {
    return (
        <SlideFrame className="items-center text-center">
            <ReaderAvatar
                userName={subject.userName}
                avatar={subject.avatar}
                tone={subject.isOwner ? "gold" : "deep"}
                className="size-24 text-4xl"
            />
            <div>
                <p className="font-quote text-gold-muted text-xl italic">
                    {voice(
                        subject,
                        "Votre année de lecture",
                        `L'année de lecture de ${subject.userName}`,
                    )}
                </p>
                <h1 className="font-quote digit-emboss mt-1 text-[7rem] tabular-nums leading-none sm:text-[8.5rem]">
                    {review.year}
                </h1>
            </div>
            <p className="text-muted-foreground mt-6 text-sm">
                <span className="touch:hidden">
                    Cliquez ou utilisez les flèches pour avancer
                </span>
                <span className="touch:inline hidden">
                    Touchez l'écran pour avancer
                </span>
            </p>
        </SlideFrame>
    );
}

/** Année sans lecture datée ni séance au carnet. */
export function EmptySlide({ review, subject }: SlideProps) {
    return (
        <SlideFrame kicker={`${review.year}, une page encore blanche`}>
            <p className="font-quote text-foreground text-3xl leading-snug">
                {voice(
                    subject,
                    `Aucune lecture datée en ${review.year} pour l'instant.`,
                    `${subject.userName} n'a daté aucune lecture en ${review.year}.`,
                )}
            </p>
            {subject.isOwner && (
                <>
                    <p className="text-muted-foreground">
                        Renseignez la date « Lu le » de vos livres terminés, ou
                        notez votre page du jour au carnet : votre bilan se
                        remplira.
                    </p>
                    <Button
                        to="/library"
                        variant="primary"
                        size="lg"
                        leftIcon={<LuLibrary size={18} />}
                        className="self-start"
                    >
                        Ouvrir ma bibliothèque
                    </Button>
                </>
            )}
        </SlideFrame>
    );
}
