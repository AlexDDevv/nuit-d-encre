import { ComponentProps, forwardRef } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { cn } from "@/lib/utils";
import type { ButtonProps } from "@/components/UI/Button";
import {
    baseClasses,
    variantClasses,
    sizeClasses,
} from "@/components/UI/Button/Button.styles";
import { ButtonSize } from "@/components/UI/Button/Button.types";

const PaginationContainer = ({
    className,
    ...props
}: ComponentProps<"nav">) => (
    <nav
        aria-label="Pagination"
        className={cn("mx-auto my-20 flex w-full justify-center", className)}
        {...props}
    />
);
PaginationContainer.displayName = "Pagination";

const PaginationContent = forwardRef<HTMLUListElement, ComponentProps<"ul">>(
    ({ className, ...props }, ref) => (
        <ul
            ref={ref}
            className={cn("flex flex-row items-center gap-2", className)}
            {...props}
        />
    ),
);
PaginationContent.displayName = "PaginationContent";

const PaginationItem = forwardRef<HTMLLIElement, ComponentProps<"li">>(
    ({ className, ...props }, ref) => (
        <li ref={ref} className={cn("", className)} {...props} />
    ),
);
PaginationItem.displayName = "PaginationItem";

type PaginationLinkProps = {
    isActive?: boolean;
} & Pick<ButtonProps, "size"> &
    ComponentProps<"button">;

const PaginationLink = ({
    className,
    isActive,
    size = "sm",
    ...props
}: PaginationLinkProps) => (
    <button
        type="button"
        aria-current={isActive ? "page" : undefined}
        className={cn(
            baseClasses,
            "disabled:cursor-default disabled:opacity-40",
            variantClasses["underlineText"],
            sizeClasses[size as ButtonSize],
            isActive && "text-foreground font-bold underline active:underline",
            className,
        )}
        {...props}
    />
);
PaginationLink.displayName = "PaginationLink";

const PaginationPrevious = ({
    className,
    ...props
}: ComponentProps<typeof PaginationLink>) => (
    <PaginationLink
        size="sm"
        className={cn("gap-1 pl-2.5", className)}
        {...props}
    >
        <LuChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span>Précédent</span>
    </PaginationLink>
);
PaginationPrevious.displayName = "PaginationPrevious";

const PaginationNext = ({
    className,
    ...props
}: ComponentProps<typeof PaginationLink>) => (
    <PaginationLink
        size="sm"
        className={cn("gap-1 pr-2.5", className)}
        {...props}
    >
        <span>Suivant</span>
        <LuChevronRight className="h-4 w-4" aria-hidden="true" />
    </PaginationLink>
);
PaginationNext.displayName = "PaginationNext";

export {
    PaginationContainer,
    PaginationContent,
    PaginationLink,
    PaginationItem,
    PaginationPrevious,
    PaginationNext,
};
