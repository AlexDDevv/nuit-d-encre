import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import { withListParam } from "@/lib/listNavigation";
import { Label } from "@/components/UI/form/Label";
import SearchField from "@/components/sections/shared/fields/SearchField";
import { cn, dismissKeyboard } from "@/lib/utils";
import { useDebounce } from "@/hooks/search/useDebounce";

type FormValues = {
    search: string;
};

export default function SearchBook({ isInLibrary }: { isInLibrary?: boolean }) {
    const [searchParams, setSearchParams] = useSearchParams();

    const { register, handleSubmit, watch } = useForm<FormValues>({
        defaultValues: {
            search: searchParams.get("search") || "",
        },
    });

    const searchValue = watch("search");
    const debouncedSearchValue = useDebounce(searchValue, 300);

    useEffect(() => {
        if (isInLibrary) {
            setSearchParams(
                (prev) =>
                    withListParam(
                        prev,
                        "search",
                        debouncedSearchValue.trim() || null,
                    ),
                { preventScrollReset: true },
            );
        } else if (searchValue === "") {
            setSearchParams((prev) => withListParam(prev, "search", null), {
                preventScrollReset: true,
            });
        }
    }, [debouncedSearchValue, isInLibrary, searchValue, setSearchParams]);

    const onSubmit = (data: FormValues) => {
        setSearchParams(
            withListParam(searchParams, "search", data.search.trim() || null),
            { preventScrollReset: true },
        );
        dismissKeyboard();
    };

    return (
        <form
            role="search"
            onSubmit={handleSubmit(onSubmit)}
            className={cn(
                "flex items-center",
                isInLibrary ? "min-w-60" : "w-full sm:max-w-md",
            )}
        >
            <Label htmlFor="search" className="sr-only">
                Rechercher un livre
            </Label>
            <SearchField
                id="search"
                type="search"
                placeholder="Titre, auteur, ISBN / EAN…"
                submit
                submitLabel="Rechercher un livre"
                {...register("search")}
                className="text-ellipsis whitespace-nowrap"
            />
        </form>
    );
}
