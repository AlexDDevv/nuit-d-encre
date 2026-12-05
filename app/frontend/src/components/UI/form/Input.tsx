import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import ErrorInput from "@/components/UI/form/ErrorInput";
import { fieldVariants } from "@/components/UI/form/field.styles";
import { fieldMessageId } from "@/lib/fieldIds";
import type { InputProps } from "@/types/types";

const Input = forwardRef<HTMLInputElement, InputProps>(
    (
        {
            className,
            type,
            state,
            errorMessage,
            hideErrorMessage = false,
            ...props
        },
        ref,
    ) => {
        // Message affiché par le champ lui-même : relié pour être lu au focus.
        const ownMessageId =
            !hideErrorMessage && errorMessage && props.id
                ? fieldMessageId(props.id)
                : undefined;
        return (
            <div className="flex w-full flex-col gap-1">
                <input
                    type={type}
                    className={cn(
                        fieldVariants({
                            kind: "input",
                            state:
                                state ?? (errorMessage ? "error" : "default"),
                        }),
                        className,
                    )}
                    ref={ref}
                    aria-invalid={errorMessage ? true : undefined}
                    aria-describedby={ownMessageId}
                    {...props}
                />
                {!hideErrorMessage && errorMessage && (
                    <ErrorInput id={ownMessageId} message={errorMessage} />
                )}
            </div>
        );
    },
);
Input.displayName = "Input";

export { Input };
