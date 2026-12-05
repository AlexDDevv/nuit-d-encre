import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa6";
import { Input } from "@/components/UI/form/Input";
import { fieldMessageId } from "@/lib/fieldIds";
import type { ProfileInputProps } from "@/types/types";

export function TextInput({ id, error, success, ...rest }: ProfileInputProps) {
    return (
        <Input
            id={id}
            aria-invalid={!!error}
            aria-describedby={error ? fieldMessageId(id) : undefined}
            errorMessage=""
            hideErrorMessage
            state={error ? "error" : success ? "success" : "default"}
            {...rest}
        />
    );
}

export function PasswordInput({
    id,
    error,
    success,
    ...rest
}: ProfileInputProps) {
    const [show, setShow] = useState(false);
    return (
        <div className="relative">
            <Input
                id={id}
                type={show ? "text" : "password"}
                aria-invalid={!!error}
                aria-describedby={error ? fieldMessageId(id) : undefined}
                errorMessage=""
                hideErrorMessage
                state={error ? "error" : success ? "success" : "default"}
                className="pr-11"
                {...rest}
            />
            <Tooltip content={show ? "Masquer" : "Afficher"}>
                <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={
                        show
                            ? "Masquer le mot de passe"
                            : "Afficher le mot de passe"
                    }
                    className="text-muted-foreground hover:text-primary focus-visible:ring-ring absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md transition-colors focus:outline-none focus-visible:ring-2"
                >
                    {show ? (
                        <FaEyeSlash size={16} aria-hidden="true" />
                    ) : (
                        <FaEye size={16} aria-hidden="true" />
                    )}
                </button>
            </Tooltip>
        </div>
    );
}
