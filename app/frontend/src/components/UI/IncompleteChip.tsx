import { FaCircleInfo } from "react-icons/fa6";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/UI/Tooltip/Tooltip";

type IncompleteChipProps = {
    className?: string;
};

/**
 * Chip sobre « Incomplet » (ambre), commun aux cartes livre et auteur.
 * Remplace l'ancien ruban diagonal. Placé en superposition dans un coin.
 */
export default function IncompleteChip({ className }: IncompleteChipProps) {
    return (
        <Tooltip content="Fiche incomplète : informations manquantes">
            <span
                className={cn(
                    "font-body p-0.75 text-xxs text-warning border-warning-border bg-ink/78 inline-flex items-center gap-1 rounded-full border px-2 font-bold tracking-wide backdrop-blur-sm",
                    className,
                )}
            >
                <FaCircleInfo size={11} aria-hidden="true" /> Incomplet
                <span className="sr-only"> : informations manquantes</span>
            </span>
        </Tooltip>
    );
}
