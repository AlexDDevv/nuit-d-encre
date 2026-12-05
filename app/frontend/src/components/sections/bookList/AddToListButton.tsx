import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { useState } from "react";
import { LuListPlus } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import AddToListDialog from "./AddToListDialog";
import { AddToListButtonProps } from "@/types/types";

/**
 * Déclencheur « Ajouter à une liste » et son dialogue. Le dialogue repart d'un
 * état neuf à chaque ouverture (clé), pour suivre les listes du serveur.
 */
export default function AddToListButton({
    book,
    variant = "full",
    className,
}: AddToListButtonProps) {
    const [dialog, setDialog] = useState({ key: 0, open: false });
    const open = () => setDialog((d) => ({ key: d.key + 1, open: true }));
    const label = `Ajouter ${book.title} à une liste`;

    return (
        <>
            {variant === "icon" ? (
                <Tooltip content="Ajouter à une liste">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={open}
                        ariaLabel={label}
                        className={className}
                    >
                        <LuListPlus aria-hidden="true" />
                    </Button>
                </Tooltip>
            ) : (
                <Button
                    variant="outline"
                    size="md"
                    onClick={open}
                    leftIcon={<LuListPlus aria-hidden="true" />}
                    ariaLabel={label}
                    className={className}
                >
                    Ajouter à une liste
                </Button>
            )}
            <AddToListDialog
                key={dialog.key}
                isOpen={dialog.open}
                onClose={() => setDialog((d) => ({ ...d, open: false }))}
                book={book}
            />
        </>
    );
}
