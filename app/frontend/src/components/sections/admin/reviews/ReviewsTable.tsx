import { LuEye } from "react-icons/lu";
import type { AdminReviewRow } from "@/types/types";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import { NoteBadge, StatusChip } from "@/components/sections/admin/ui/chips";
import { DeleteBtn } from "@/components/sections/admin/ui/DataTable";
import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";

const readToggleClass =
    "font-body text-muted-foreground hover:text-primary focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2";

const deleteLabel = (r: AdminReviewRow) =>
    `Supprimer la critique de ${r.user?.userName ?? "Lecteur supprimé"}`;

const GRID = "@4xl:grid-cols-[1.4fr_1fr_auto_2fr_auto_auto_auto]";

/** Tableau des critiques (en-tête bureau + lignes desktop/mobile + dépliage). */
export default function ReviewsTable({
    reviews,
    expanded,
    setExpanded,
    onDelete,
}: {
    reviews: AdminReviewRow[];
    expanded: string | null;
    setExpanded: (v: string | null) => void;
    onDelete: (r: AdminReviewRow) => void;
}) {
    return (
        <div className="border-border bg-card @container overflow-hidden rounded-xl border-2">
            {/* En-tête bureau */}
            <div
                className={`border-border bg-muted/30 @4xl:grid hidden border-b-2 px-4 py-3 ${GRID} @4xl:items-center @4xl:gap-4`}
            >
                {[
                    "Livre",
                    "Utilisateur",
                    "Note",
                    "Extrait",
                    "Statut",
                    "Date",
                    "Actions",
                ].map((h, i) => (
                    <span
                        key={h}
                        className={`font-body text-muted-foreground tracking-label text-xs font-bold uppercase ${
                            i === 6 ? "text-right" : ""
                        }`}
                    >
                        {h}
                    </span>
                ))}
            </div>
            <ul className="divide-border/45 divide-y-2">
                {reviews.map((r) => {
                    const open = expanded === r.id;
                    return (
                        <li
                            key={r.id}
                            className="hover:bg-muted/20 group transition-colors"
                        >
                            {/* Ligne bureau */}
                            <div
                                className={`@4xl:grid hidden items-center gap-4 px-4 py-3 ${GRID}`}
                            >
                                <TruncatedTooltip>
                                    <span className="font-quote text-foreground truncate text-sm">
                                        « {r.book.title} »
                                    </span>
                                </TruncatedTooltip>
                                <span className="flex min-w-0 items-center gap-2">
                                    <ReaderAvatar
                                        userName={
                                            r.user?.userName ??
                                            "Lecteur supprimé"
                                        }
                                        avatar={r.user?.avatar ?? null}
                                        tone="tinted"
                                        spin="hover"
                                        className="size-6.5 text-xxs"
                                    />
                                    <TruncatedTooltip>
                                        <span className="font-body text-muted-foreground truncate text-xs">
                                            {r.user?.userName ??
                                                "Lecteur supprimé"}
                                        </span>
                                    </TruncatedTooltip>
                                </span>
                                <NoteBadge note={r.rating} />
                                <span className="font-body text-muted-foreground/90 truncate text-xs italic">
                                    {r.reviewText || "-"}
                                </span>
                                <StatusChip />
                                <span className="font-body text-muted-foreground whitespace-nowrap text-xs">
                                    {new Date(r.createdAt).toLocaleDateString(
                                        "fr-FR",
                                    )}
                                </span>
                                <div className="flex items-center justify-end gap-1.5 opacity-75 transition-opacity group-hover:opacity-100">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setExpanded(open ? null : r.id)
                                        }
                                        aria-expanded={open}
                                        className={readToggleClass}
                                    >
                                        <LuEye aria-hidden="true" />{" "}
                                        {open ? "Réduire" : "Lire"}
                                    </button>
                                    <DeleteBtn
                                        onClick={() => onDelete(r)}
                                        label={deleteLabel(r)}
                                    />
                                </div>
                            </div>

                            {/* Carte mobile */}
                            <div className="@4xl:hidden flex flex-col gap-2 px-4 py-3.5">
                                <div className="flex items-start justify-between gap-3">
                                    <span className="font-quote text-foreground text-base">
                                        « {r.book.title} »
                                    </span>
                                    <NoteBadge note={r.rating} />
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="flex items-center gap-2">
                                        <ReaderAvatar
                                            userName={
                                                r.user?.userName ??
                                                "Lecteur supprimé"
                                            }
                                            avatar={r.user?.avatar ?? null}
                                            tone="tinted"
                                            spin="hover"
                                            className="text-xxs size-6"
                                        />
                                        <span className="font-body text-muted-foreground text-xs">
                                            {r.user?.userName ??
                                                "Lecteur supprimé"}
                                        </span>
                                    </span>
                                    <StatusChip />
                                </div>
                                <p
                                    className={`font-body text-muted-foreground/90 text-sm italic ${
                                        open ? "" : "line-clamp-2"
                                    }`}
                                >
                                    {r.reviewText || "-"}
                                </p>
                                <div className="flex items-center justify-between gap-3 pt-1">
                                    <span className="font-body text-muted-foreground/80 text-xs">
                                        {new Date(
                                            r.createdAt,
                                        ).toLocaleDateString("fr-FR")}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setExpanded(open ? null : r.id)
                                            }
                                            aria-expanded={open}
                                            className={readToggleClass}
                                        >
                                            <LuEye aria-hidden="true" />{" "}
                                            {open ? "Réduire" : "Lire"}
                                        </button>
                                        <DeleteBtn
                                            onClick={() => onDelete(r)}
                                            label={deleteLabel(r)}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Panneau déplié */}
                            {open && r.reviewText && (
                                <div className="border-border/50 bg-popover/40 @4xl:px-6 border-t-2 px-4 py-4">
                                    <div className="flex items-start gap-3">
                                        <span className="text-primary/45 mt-0.5 text-sm">
                                            “
                                        </span>
                                        <div>
                                            <p className="font-quote text-foreground/90 text-pretty text-base italic leading-relaxed">
                                                {r.reviewText}
                                            </p>
                                            <p className="font-body text-muted-foreground mt-2 text-xs">
                                                -{" "}
                                                {r.user?.userName ??
                                                    "Lecteur supprimé"}{" "}
                                                sur « {r.book.title} » de{" "}
                                                {r.book.author.firstname}{" "}
                                                {r.book.author.lastname}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
