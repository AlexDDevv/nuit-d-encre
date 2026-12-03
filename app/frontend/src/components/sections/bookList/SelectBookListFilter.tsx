import { useSearchParams } from "react-router-dom";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/UI/Select";
import { selectTriggerClass } from "@/components/UI/form/field.styles";
import { useMyBookLists } from "@/hooks/bookList/useBookLists";
import { BOOK_LIST_PARAM, withListParam } from "@/lib/listNavigation";
import { cn } from "@/lib/utils";

/** Filtre de la bibliothèque par liste (`?liste=`), absent sans liste. */
export default function SelectBookListFilter() {
    const { lists } = useMyBookLists();
    const [searchParams, setSearchParams] = useSearchParams();
    const selected = searchParams.get(BOOK_LIST_PARAM) ?? "";

    if (lists.length === 0) return null;

    return (
        <Select
            value={selected}
            onValueChange={(listId) =>
                setSearchParams(
                    withListParam(searchParams, BOOK_LIST_PARAM, listId),
                    { preventScrollReset: true },
                )
            }
        >
            <SelectTrigger
                aria-label="Filtrer par liste"
                className={cn(
                    selectTriggerClass,
                    "w-full min-w-0 sm:w-60 sm:shrink-0",
                    selected && "border-primary/60 text-primary",
                )}
            >
                <SelectValue placeholder="Filtrer par liste" />
            </SelectTrigger>
            <SelectContent animate={true}>
                {lists.map((list, index) => (
                    <SelectItem
                        key={list.id}
                        value={list.id}
                        animate={true}
                        index={index}
                    >
                        {list.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
