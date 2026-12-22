import { useImportRewardDue } from "@/hooks/libraryImport/useImportRewardDue";
import { LuStar } from "react-icons/lu";
import StatChip from "@/components/UI/StatChip";
import StateNote from "@/components/UI/StateNote";
import XpPill from "@/components/UI/Banner/XpPill";
import SwitchRow from "@/components/sections/shared/fields/SwitchRow";
import { STATUS_COLORS } from "@/constants/bookStatus";
import { useXpReward } from "@/hooks/gamification/useXpReward";
import { countOf, pluralOf } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ImportSummaryProps, UserBookStatus } from "@/types/types";
import UndatedReadNote from "./UndatedReadNote";

/** Statuts qu'un export Goodreads peut donner. */
const STATUSES: { value: UserBookStatus; one: string; many: string }[] = [
    { value: "TO_READ", one: "à lire", many: "à lire" },
    { value: "READING", one: "en cours", many: "en cours" },
    { value: "READ", one: "lu", many: "lus" },
];

const ratingsNotice = (count: number) =>
    count > 1
        ? `Vos ${countOf(count, "note", "notes")} en étoiles seront publiques, même si votre bibliothèque est privée. Elles sont arrondies\u00a0: 4,75 devient 5.`
        : "Votre note en étoiles sera publique, même si votre bibliothèque est privée. Elle est arrondie\u00a0: 4,75 devient 5.";

/**
 * Ce qui va être importé : compteurs, lignes écartées, reprise des notes et
 * récompense. Avec `action`, panneau latéral qui suit le défilement.
 */
export default function ImportSummary({
    draft: { books, unreadableCount },
    summary,
    includeRatings,
    onIncludeRatingsChange,
    disabled,
    action,
}: ImportSummaryProps) {
    const xp = useXpReward("LIBRARY_IMPORTED");
    const isRewardDue = useImportRewardDue();
    const isPanel = !!action;

    return (
        <section
            aria-label="Votre import"
            className={cn(
                "flex flex-col gap-4",
                isPanel &&
                    "border-border bg-card w-85 sticky top-6 shrink-0 rounded-xl border-2 p-6",
            )}
        >
            <div className="flex flex-wrap gap-2">
                <StatChip
                    value={books.length}
                    label={pluralOf(books.length, "livre", "livres")}
                    primary
                />
                {STATUSES.map(({ value, one, many }) => {
                    const count = summary.byStatus[value];
                    return (
                        count > 0 && (
                            <StatChip
                                key={value}
                                value={count}
                                label={pluralOf(count, one, many)}
                                dotClass={STATUS_COLORS[value].dot}
                            />
                        )
                    );
                })}
            </div>
            {unreadableCount > 0 && (
                <StateNote tone="info">
                    {countOf(
                        unreadableCount,
                        "ligne du fichier est écartée",
                        "lignes du fichier sont écartées",
                    )}{" "}
                    : il y manque le titre ou l'auteur.
                </StateNote>
            )}
            {isPanel && <UndatedReadNote count={summary.undatedRead} />}
            {summary.rated > 0 && (
                <div
                    className={
                        isPanel
                            ? "border-hairline border-y border-dashed py-1.5"
                            : "border-border bg-card rounded-xl border-2 px-4 py-1.5"
                    }
                >
                    <SwitchRow
                        id="import-ratings"
                        label="Reprendre mes notes"
                        description={ratingsNotice(summary.rated)}
                        icon={LuStar}
                        checked={includeRatings}
                        disabled={disabled}
                        onCheckedChange={onIncludeRatingsChange}
                    />
                </div>
            )}
            {isRewardDue && xp !== undefined && (
                <p className="text-muted-foreground font-body text-sm">
                    À la fin de votre premier import : <XpPill amount={xp} />
                </p>
            )}
            {action}
        </section>
    );
}
