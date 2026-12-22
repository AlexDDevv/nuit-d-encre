import { LuExternalLink } from "react-icons/lu";
import Button from "@/components/UI/Button";
import SectionHairline from "@/components/sections/shared/SectionHairline";

/** Libellé tel qu'il s'affiche chez Goodreads. */
const Term = ({ children }: { children: string }) => (
    <strong className="text-foreground">{children}</strong>
);

const STEPS = [
    <>
        Ouvrez <Term>Mes livres</Term>.
    </>,
    <>
        Dans la colonne de gauche, choisissez <Term>Importer et exporter</Term>.
    </>,
    <>
        Cliquez sur <Term>Exporter la bibliothèque</Term>, puis téléchargez le
        fichier dès qu'il est prêt.
    </>,
];

/** Où trouver le fichier chez Goodreads, en trois étapes. */
export default function GoodreadsSteps() {
    return (
        <section className="flex flex-col gap-2">
            <SectionHairline as="h2" label="Chez Goodreads" />
            <ol>
                {STEPS.map((step, i) => (
                    <li
                        key={i}
                        className="border-hairline text-muted-foreground font-body flex gap-3.5 border-b border-dashed py-3 text-base last:border-b-0"
                    >
                        <span
                            aria-hidden="true"
                            className="font-quote text-gold-muted w-6 shrink-0 text-center text-2xl leading-6"
                        >
                            {i + 1}
                        </span>
                        <span>{step}</span>
                    </li>
                ))}
            </ol>
            <Button
                variant="link"
                size="link"
                className="self-start"
                to="https://www.goodreads.com/review/import"
                ariaLabel="Ouvrir Goodreads"
                rightIcon={<LuExternalLink size={14} aria-hidden="true" />}
            >
                Ouvrir Goodreads
            </Button>
        </section>
    );
}
