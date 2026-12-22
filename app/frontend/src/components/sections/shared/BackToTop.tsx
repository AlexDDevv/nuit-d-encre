import { LuArrowUp } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import { cn } from "@/lib/utils";

// Bouton flottant, posé au-dessus de la barre d'onglets sur mobile.
export default function BackToTop({ visible }: { visible: boolean }) {
    return (
        <div
            className={cn(
                "bg-card/85 bottom-tab-bar fixed right-4 z-30 mb-4 rounded-lg shadow-md backdrop-blur-sm transition-all duration-300 md:bottom-0",
                visible
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-3 opacity-0",
            )}
        >
            <Button
                variant="outlineMuted"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                ariaLabel="Revenir en haut de la page"
                icon={<LuArrowUp />}
            />
        </div>
    );
}
