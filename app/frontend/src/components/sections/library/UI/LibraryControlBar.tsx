import { LibraryControlBarProps } from "@/types/types";

/** Barre de contrôle collante de la bibliothèque (filtres, actions). */
export default function LibraryControlBar({
    children,
}: LibraryControlBarProps) {
    return (
        <div className="border-border bg-card/86 sticky top-0 z-30 -mx-4 border-y px-4 py-4 backdrop-blur-sm sm:mx-0 sm:rounded-xl sm:border-2 sm:px-5">
            {children}
        </div>
    );
}
