import { LIBRARY_IMPORTS_PER_DAY } from "@/lib/libraryImport";
import Button from "@/components/UI/Button";
import StateNote from "@/components/UI/StateNote";

/** Limite du jour atteinte : cet import n'est pas parti. */
export default function ImportLimitStep() {
    return (
        <div className="max-w-190 flex flex-col items-start gap-6">
            <StateNote
                role="alert"
                tone="warning"
                title={`Vous avez déjà lancé ${LIBRARY_IMPORTS_PER_DAY} imports aujourd'hui`}
                className="w-full"
            >
                Celui-ci n'a pas été lancé, et vos rayons n'ont pas changé.
                Revenez demain avec votre fichier.
            </StateNote>
            <Button
                to="/library"
                variant="outline"
                size="touch"
                className="max-sm:w-full"
            >
                Retourner à vos rayons
            </Button>
        </div>
    );
}
