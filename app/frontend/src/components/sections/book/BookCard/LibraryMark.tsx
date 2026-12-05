import { FaCheck } from "react-icons/fa6";
import { Tooltip } from "@/components/UI/Tooltip/Tooltip";

/**
 * Marqueur doré discret « Dans ma bibliothèque » (coche dans une pastille dorée),
 * affiché en superposition uniquement lorsque le livre est dans la bibliothèque
 * de l'utilisateur.
 */
export default function LibraryMark() {
    return (
        <Tooltip content="Dans ma bibliothèque">
            <span
                className="bg-primary text-primary-foreground ring-ink/50 grid h-7 w-7 place-items-center rounded-full shadow-lg ring-1"
                aria-label="Dans ma bibliothèque"
                role="img"
            >
                <FaCheck aria-hidden="true" />
            </span>
        </Tooltip>
    );
}
