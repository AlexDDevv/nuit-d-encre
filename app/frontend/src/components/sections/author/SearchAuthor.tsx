import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import { withListParam } from "@/lib/listNavigation";
import { Label } from "@/components/UI/form/Label";
import SearchField from "@/components/sections/shared/fields/SearchField";
import { dismissKeyboard } from "@/lib/utils";

type FormValues = {
    search: string;
};

export default function SearchAuthor() {
    const [searchParams, setSearchParams] = useSearchParams();

    const { register, handleSubmit, watch } = useForm<FormValues>({
        defaultValues: {
            search: searchParams.get("search") || "",
        },
    });

    const searchValue = watch("search");

    useEffect(() => {
        if (searchValue === "" && searchParams.has("search")) {
            setSearchParams(withListParam(searchParams, "search", null), {
                preventScrollReset: true,
            });
        }
    }, [searchValue, searchParams, setSearchParams]);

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
            className="flex w-full max-w-lg items-center"
        >
            <Label htmlFor="search" className="sr-only">
                Rechercher un auteur
            </Label>
            <SearchField
                id="search"
                type="search"
                placeholder="Nom ou prénom…"
                submit
                submitLabel="Rechercher un auteur"
                {...register("search")}
                className="text-ellipsis whitespace-nowrap"
            />
        </form>
    );
}
