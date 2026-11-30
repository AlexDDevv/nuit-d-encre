import { IconType } from "react-icons";
import MoonMedallion from "./MoonMedallion";
import Ornament from "./Ornament";

/**
 * En-tête éditorial des fiches de l'atelier : médaillon lunaire, sur-titre mono,
 * titre, sous-titre manuscrit et ornement de clôture.
 */
export default function FormEditorialHeader({
    icon: Icon,
    eyebrow,
    title,
    subtitle,
}: {
    icon: IconType;
    eyebrow: string;
    title: string;
    subtitle: string;
}) {
    return (
        <header className="fade-up mb-6 flex flex-col items-center text-center">
            <MoonMedallion size={58} ring />
            <span className="text-primary/70 tracking-ornament mt-4 flex items-center gap-2 font-mono text-xs font-medium uppercase">
                <Icon size={13} /> {eyebrow}
            </span>
            <h1 className="text-foreground font-quote xs:text-3xl mt-3 text-2xl font-medium leading-tight tracking-tight sm:text-4xl">
                {title}
            </h1>
            <p className="text-muted-foreground font-quote mt-3 max-w-[52ch] text-pretty text-base italic leading-snug">
                {subtitle}
            </p>
            <Ornament className="mt-5" width="w-12" />
        </header>
    );
}
