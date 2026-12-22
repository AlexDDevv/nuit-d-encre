import Pagination from "@/components/UI/Pagination";
import { formatNumber } from "@/lib/format";
import { ListPagerProps } from "@/types/types";

/** Pied d'une liste déjà chargée : « 21 à 40 sur 312 » et pagination. */
export default function ListPager({
    from,
    to,
    total,
    page,
    perPage,
    onPageChange,
}: ListPagerProps) {
    if (total <= perPage) return null;
    return (
        <div className="flex flex-col items-center gap-1">
            <p className="text-muted-foreground font-body text-sm">
                {formatNumber(from)} à {formatNumber(to)} sur{" "}
                {formatNumber(total)}
            </p>
            <Pagination
                className="my-0 w-max"
                currentPage={page}
                totalCount={total}
                perPage={perPage}
                onPageChange={onPageChange}
            />
        </div>
    );
}
