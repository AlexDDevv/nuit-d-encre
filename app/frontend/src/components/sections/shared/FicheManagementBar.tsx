import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import Button from "@/components/UI/Button/Button";

export default function FicheManagementBar({
    canEdit,
    canDelete,
    editTo,
    editLabel,
    editAriaLabel,
    onDelete,
    isDeleting,
    deleteAriaLabel,
    className,
    children,
}: {
    canEdit: boolean;
    canDelete: boolean;
    editTo: string;
    editLabel: string;
    editAriaLabel: string;
    onDelete: () => void;
    isDeleting: boolean;
    deleteAriaLabel: string;
    className?: string;
    /** Actions propres à la fiche, placées avant « Modifier » (droits à la charge de l'appelant). */
    children?: ReactNode;
}) {
    if (!canEdit && !canDelete) return null;
    return (
        <section
            className={cn(
                "border-hairline flex items-center justify-between border-t pt-6",
                className,
            )}
        >
            <span className="text-muted-foreground text-xxs tracking-caps font-mono uppercase">
                Gestion de la fiche · propriétaire ou administrateur
            </span>
            <div className="flex flex-wrap gap-3">
                {children}
                {canEdit && (
                    <Button
                        ariaLabel={editAriaLabel}
                        to={editTo}
                        variant="outline"
                        size="sm"
                    >
                        {editLabel}
                    </Button>
                )}
                {canDelete && (
                    <Button
                        ariaLabel={deleteAriaLabel}
                        variant="destructive"
                        size="sm"
                        onClick={onDelete}
                        loading={isDeleting}
                        disabled={isDeleting}
                    >
                        Supprimer
                    </Button>
                )}
            </div>
        </section>
    );
}
