import FilterSegments from "@/components/UI/FilterSegments";
import { STATUS_COLORS } from "@/constants/bookStatus";
import { UserBookStatus } from "@/types/types";

const SEGMENTS: { value: UserBookStatus; label: string }[] = [
    { value: "TO_READ", label: "À lire" },
    { value: "READING", label: "En cours" },
    { value: "READ", label: "Lu" },
    { value: "PAUSED", label: "En pause" },
    { value: "ABANDONED", label: "Abandonné" },
];

type StatusFilterSegmentsProps = {
    selectedStatus: UserBookStatus | "";
    onStatusChange: (status: UserBookStatus | "") => void;
    countByStatus: Record<UserBookStatus, number>;
    total: number;
};

/** Filtre par statut de lecture, avec un compteur par statut sur la collection. */
export default function StatusFilterSegments({
    selectedStatus,
    onStatusChange,
    countByStatus,
    total,
}: StatusFilterSegmentsProps) {
    return (
        <FilterSegments<UserBookStatus | "">
            ariaLabel="Filtrer par statut"
            value={selectedStatus}
            onChange={onStatusChange}
            segments={[
                { value: "", label: "Tout", count: total },
                ...SEGMENTS.map((seg) => ({
                    ...seg,
                    count: countByStatus[seg.value],
                    dotClass: STATUS_COLORS[seg.value].dot,
                })),
            ]}
        />
    );
}
