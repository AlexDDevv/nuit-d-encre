import { LuGlobe, LuLock } from "react-icons/lu";
import StatChip from "@/components/UI/StatChip";
import { BookListStatChipsProps } from "@/types/types";

/** Compteurs de la vue Listes : en tout, publiques, pour vous seul. */
export default function BookListStatChips({ lists }: BookListStatChipsProps) {
    if (lists.length === 0) return null;
    const publicCount = lists.filter((list) => !list.isPrivate).length;
    return (
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <StatChip
                value={lists.length}
                label={`liste${lists.length > 1 ? "s" : ""} en tout`}
                primary
            />
            <StatChip
                value={publicCount}
                label={`publique${publicCount > 1 ? "s" : ""}`}
                icon={LuGlobe}
            />
            <StatChip
                value={lists.length - publicCount}
                label="pour vous seul"
                icon={LuLock}
            />
        </div>
    );
}
