import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/UI/Select";
import { cn, slugify } from "@/lib/utils";
import { selectTriggerClass } from "@/components/UI/form/field.styles";
import { Skeleton } from "@/components/UI/skeleton/Skeleton";
import { CategoryBook } from "@/types/types";
import { useLocation, useSearchParams } from "react-router-dom";
import { withListParam } from "@/lib/listNavigation";
import Button from "@/components/UI/Button/Button";
import { useCategoriesData } from "@/hooks/category/useCategoriesData";
import { isNotFoundError } from "@/lib/graphqlErrors";

export default function SelectCategory() {
    const { categories, isLoadingCategories, errorCategories } =
        useCategoriesData();
    const [searchParams, setSearchParams] = useSearchParams();
    const location = useLocation();
    const isInBooksPage = location.pathname === "/books";

    if (isLoadingCategories) {
        return (
            <Skeleton className="bg-popover/70 border-border flex h-10 w-full min-w-0 rounded-lg border-2 sm:w-60 sm:shrink-0" />
        );
    }

    if (errorCategories) {
        if (isNotFoundError(errorCategories)) {
            throw new Response("Categories not found", { status: 404 });
        }

        // Pour les autres erreurs GraphQL
        throw new Response("Error loading categories", { status: 500 });
    }

    if (!categories) {
        throw new Response("Categories not found", { status: 404 });
    }

    const selectedCategoryId = searchParams.get("categoryId");

    const filterByCategory = (categoryId: string) => {
        const category = categories.find(
            (category: CategoryBook) => category.id === categoryId,
        );
        if (!category) return;

        const slug = slugify(category.name);
        const isSelected = searchParams.get("category") === slug;
        const newParams = withListParam(
            searchParams,
            "categoryId",
            isSelected ? null : category.id,
        );

        if (isSelected) newParams.delete("category");
        else newParams.set("category", slug);

        setSearchParams(newParams, { preventScrollReset: true });
    };

    const handleResetFilter = () => {
        const newParams = withListParam(searchParams, "categoryId", null);
        newParams.delete("category");

        setSearchParams(newParams, { preventScrollReset: true });
    };

    return (
        <>
            <Select
                value={selectedCategoryId ?? ""}
                onValueChange={filterByCategory}
            >
                <SelectTrigger
                    className={cn(
                        selectTriggerClass,
                        "w-full min-w-0 sm:w-60 sm:shrink-0",
                    )}
                >
                    <SelectValue placeholder="Sélectionnez une catégorie" />
                </SelectTrigger>
                <SelectContent animate={true}>
                    {categories.map((category: CategoryBook, index: number) => (
                        <SelectItem
                            key={category.id}
                            value={category.id}
                            animate={true}
                            index={index}
                        >
                            {category.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {isInBooksPage && selectedCategoryId && (
                <Button
                    ariaLabel="Retirer le filtre sur la catégorie"
                    children="Retirer le filtre"
                    onClick={handleResetFilter}
                />
            )}
        </>
    );
}
