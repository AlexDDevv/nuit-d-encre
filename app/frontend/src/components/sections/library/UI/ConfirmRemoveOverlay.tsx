import { FaTrashCan } from "react-icons/fa6";
import { LuTriangleAlert } from "react-icons/lu";
import Button from "@/components/UI/Button";
import { cn } from "@/lib/utils";
import { notesLossWarning } from "@/lib/readingSession";

type ConfirmRemoveOverlayProps = {
    title: string;
    onConfirm: () => void;
    onCancel: () => void;
    loading?: boolean;
    /** `row` : voile compact sur une ligne de la vue Liste (hauteur réduite). */
    layout?: "card" | "row";
    /** Notes du carnet perdues avec le livre : avertissement si > 0. */
    noteCount?: number | null;
};

/**
 * Voile de confirmation de retrait d'un ouvrage de la bibliothèque, superposé à
 * la carte/ligne. Partagé par les vues Grille et Liste.
 */
export default function ConfirmRemoveOverlay({
    title,
    onConfirm,
    onCancel,
    loading,
    layout = "card",
    noteCount,
}: ConfirmRemoveOverlayProps) {
    const isRow = layout === "row";

    return (
        <div
            className={cn(
                "bg-ink/92 absolute inset-0 z-40 flex items-center justify-center rounded-xl px-4 text-center backdrop-blur-sm",
                isRow
                    ? "flex-col gap-2 sm:flex-row sm:justify-between sm:gap-4 sm:text-left"
                    : "flex-col gap-3",
            )}
        >
            {isRow ? (
                <p className="text-foreground font-quote min-w-0 max-w-full truncate text-sm italic">
                    Retirer{" "}
                    <span className="text-muted-foreground font-body text-xs not-italic">
                        « {title} »
                    </span>{" "}
                    de vos rayons ?
                </p>
            ) : (
                <p className="text-foreground font-quote text-sm italic leading-snug">
                    Retirer
                    <br />
                    <span className="text-muted-foreground font-body text-xs not-italic">
                        « {title} »
                    </span>
                    <br />
                    de vos rayons ?
                </p>
            )}
            {!!noteCount && (
                <p className="text-warning font-body flex items-start gap-1.5 text-left text-xs font-bold leading-snug">
                    <LuTriangleAlert
                        size={13}
                        aria-hidden="true"
                        className="mt-px shrink-0"
                    />
                    {notesLossWarning(noteCount)}
                </p>
            )}
            <div
                className={cn(
                    "flex items-center gap-2",
                    isRow ? "shrink-0 flex-row" : "w-full max-w-32 flex-col",
                )}
            >
                <Button
                    variant="destructiveGhost"
                    size="sm"
                    onClick={onConfirm}
                    disabled={loading}
                    leftIcon={<FaTrashCan size={12} aria-hidden="true" />}
                    className={cn(!isRow && "w-full")}
                >
                    Retirer
                </Button>
                <Button
                    variant="text"
                    size="sm"
                    onClick={onCancel}
                    className={cn(!isRow && "w-full")}
                >
                    Annuler
                </Button>
            </div>
        </div>
    );
}
