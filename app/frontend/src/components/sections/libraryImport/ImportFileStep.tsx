import { LuLock } from "react-icons/lu";
import StateNote from "@/components/UI/StateNote";
import SectionHairline from "@/components/sections/shared/SectionHairline";
import { useIsBelow } from "@/hooks/responsive/useMediaQuery";
import { ImportFileStepProps } from "@/types/types";
import FilePicker from "./FilePicker";
import FileRefusalNote from "./FileRefusalNote";
import GoodreadsSteps from "./GoodreadsSteps";

/**
 * Première étape : récupérer le fichier chez Goodreads, puis le choisir. Sur
 * une colonne, un refus fait passer le choix du fichier devant les étapes.
 */
export default function ImportFileStep(props: ImportFileStepProps) {
    const isStacked = useIsBelow("xl");
    const steps = (
        <div key="steps" className="xl:col-span-2">
            <GoodreadsSteps />
        </div>
    );
    const picker = (
        <section key="file" className="flex flex-col gap-4 xl:col-span-3">
            <SectionHairline as="h2" label="Votre fichier" />
            {props.refusal && <FileRefusalNote refusal={props.refusal} />}
            <FilePicker {...props} />
            <StateNote tone="info" icon={LuLock}>
                Le fichier est lu sur votre appareil. Vos critiques, vos notes
                privées et vos étagères Goodreads ne nous sont pas envoyées.
            </StateNote>
        </section>
    );

    return (
        <>
            <div className="grid items-start gap-8 xl:grid-cols-5 xl:gap-10">
                {isStacked && props.refusal ? [picker, steps] : [steps, picker]}
            </div>
            <p className="text-muted-foreground font-body text-balance text-center text-sm md:hidden">
                Le fichier est plus simple à récupérer sur un ordinateur. Vous
                pourrez ensuite suivre l'import depuis votre téléphone.
            </p>
        </>
    );
}
