import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import Button from "@/components/UI/Button/Button";
import ReportButton from "@/components/sections/moderation/ReportButton";
import { ReportTarget } from "@/types/types";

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
    report,
    ownerId,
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
    /** Signalement de la fiche, proposé à qui ne peut pas la modifier. */
    report?: ReportTarget;
    /** Créateur de la fiche : il la modifie, il ne la signale pas. */
    ownerId?: string | null;
}) {
    const canReport = !!report && !canEdit;
    if (!canEdit && !canDelete && !canReport) return null;
    return (
        <section
            className={cn(
                "border-hairline flex items-center justify-between border-t pt-6",
                className,
            )}
        >
            <span className="text-muted-foreground text-xxs tracking-caps font-mono uppercase">
                Gestion de la fiche
                {(canEdit || canDelete) && " · propriétaire ou équipe"}
            </span>
            <div className="flex flex-wrap gap-3">
                {children}
                {canReport && (
                    <ReportButton
                        variant="text"
                        target={report}
                        ownerId={ownerId}
                    />
                )}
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
