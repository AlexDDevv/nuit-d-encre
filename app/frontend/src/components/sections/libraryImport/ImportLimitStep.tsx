import Button from "@/components/UI/Button";
import StateNote from "@/components/UI/StateNote";

/** Trois imports par jour : celui-ci n'est pas parti. */
export default function ImportLimitStep() {
    return (
        <div className="max-w-190 flex flex-col items-start gap-6">
            <StateNote
                role="alert"
                tone="warning"
                title="Vous avez déjà lancé trois imports aujourd'hui"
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
