import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/UI/Select";
import { cn } from "@/lib/utils";
import { TypeSelectOptions } from "@/types/types";
import { Control, Controller, FieldPath, FieldValues } from "react-hook-form";

type TypeSelectProps<T extends FieldValues> = {
    control: Control<T>;
    name: FieldPath<T>;
    message: string;
    selectSomething: string;
    options: TypeSelectOptions[];
    disabled?: boolean;
    className?: string;
    id?: string;
};

export default function TypeSelect<T extends FieldValues>({
    control,
    name,
    message,
    selectSomething,
    options,
    disabled = false,
    className,
    id,
}: TypeSelectProps<T>) {
    return (
        <Controller
            control={control}
            name={name}
            rules={{ required: message }}
            render={({ field, fieldState }) => {
                const error = fieldState.error;
                const classError = error
                    ? "border-error/70 hover:border-error focus:border-error focus:shadow-focus-halo-error data-[state=open]:border-error data-[state=open]:shadow-focus-halo-error"
                    : "";

                return (
                    <Select
                        value={String(field.value ?? "")}
                        // Radix recopie la valeur dans un <select> natif caché
                        // puis la relit : après un `reset` (formulaire de
                        // modification), si ses <option> ne sont pas encore
                        // inscrites, il relit "" et effacerait la valeur
                        // préremplie. Aucune option ne vaut "".
                        onValueChange={(value) => {
                            if (value) field.onChange(value);
                        }}
                        disabled={disabled}
                    >
                        <SelectTrigger
                            id={id}
                            className={cn(className, classError)}
                        >
                            <SelectValue placeholder={selectSomething} />
                        </SelectTrigger>
                        <SelectContent animate={true}>
                            {options.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                );
            }}
        />
    );
}
