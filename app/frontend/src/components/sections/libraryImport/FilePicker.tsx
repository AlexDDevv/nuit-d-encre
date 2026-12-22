import { ChangeEvent, useRef } from "react";
import { LuFileUp } from "react-icons/lu";
import Button from "@/components/UI/Button";
import IconMedallion from "@/components/UI/IconMedallion";
import { useFileDrop } from "@/hooks/file/useFileDrop";
import { formatNumber } from "@/lib/format";
import { LIBRARY_IMPORT_MAX_BOOKS } from "@/lib/libraryImport";
import { cn } from "@/lib/utils";
import { ImportFileStepProps } from "@/types/types";

/**
 * Choix du fichier : un bouton au téléphone, une zone de dépôt qui porte ce
 * même bouton sur grand écran.
 */
export default function FilePicker({
    refusal,
    isReading,
    onFile,
}: ImportFileStepProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const zoneRef = useRef<HTMLDivElement>(null);
    const isOver = useFileDrop(zoneRef, onFile);

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        // Le même fichier, corrigé, doit pouvoir être choisi à nouveau.
        event.target.value = "";
        if (file) onFile(file);
    };

    const label = refusal ? "Choisir un autre fichier" : "Choisir le fichier";

    return (
        <div
            ref={zoneRef}
            className={cn(
                "text-muted-foreground font-body flex flex-col items-center justify-center gap-3.5 text-center text-sm",
                "lg:min-h-75 lg:border-input-border lg:bg-sunken/40 transition-colors duration-200 lg:rounded-xl lg:border-2 lg:border-dashed lg:px-6 lg:py-8",
                isOver &&
                    "lg:border-primary lg:bg-secondary/40 lg:shadow-focus-halo lg:border-solid",
            )}
        >
            <span className="max-lg:hidden">
                <IconMedallion>
                    <LuFileUp size={20} aria-hidden="true" />
                </IconMedallion>
            </span>
            <p className="font-quote text-foreground text-2xl italic max-lg:hidden">
                {isOver
                    ? "Lâchez, nous nous occupons du reste"
                    : refusal
                      ? "Déposez un autre fichier"
                      : "Déposez votre fichier ici"}
            </p>
            <div className={cn("contents", isOver && "lg:hidden")}>
                <span className="max-lg:hidden">ou</span>
                <input
                    ref={inputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={handleChange}
                />
                <Button
                    size="touch"
                    className="w-full lg:w-auto"
                    loading={isReading}
                    leftIcon={<LuFileUp size={18} aria-hidden="true" />}
                    onClick={() => inputRef.current?.click()}
                >
                    {isReading ? "Lecture du fichier…" : label}
                </Button>
                <p>
                    Fichier .csv, {formatNumber(LIBRARY_IMPORT_MAX_BOOKS)}{" "}
                    livres au plus
                </p>
            </div>
        </div>
    );
}
