import Kicker from "@/components/sections/shared/Kicker";
import { cn } from "@/lib/utils";
import { PageHeaderProps } from "@/types/types";

/**
 * En-tête éditorial d'une page : surtitre (lien de retour avec `kickerTo`),
 * titre, mot d'accueil, puis onglets et compteurs en enfants. Le titre ne reçoit
 * le focus que par script (`titleRef`), comme `<main>` : sans anneau.
 */
export default function PageHeader({
    kicker,
    kickerTo,
    title,
    lead,
    aside,
    size = "md",
    titleRef,
    children,
}: PageHeaderProps) {
    return (
        <header>
            <Kicker to={kickerTo} className={kickerTo ? "-mt-3" : "mb-3"}>
                {kicker}
            </Kicker>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <h1
                    ref={titleRef}
                    tabIndex={titleRef ? -1 : undefined}
                    className={cn(
                        "text-foreground font-quote text-balance outline-none",
                        size === "lg"
                            ? "text-5xl leading-none"
                            : "text-4xl font-medium leading-tight lg:text-5xl",
                    )}
                >
                    {title}
                </h1>
                {aside}
            </div>
            <p className="text-muted-foreground font-quote mt-4 max-w-2xl text-balance text-base italic leading-relaxed">
                {lead}
            </p>
            {children}
        </header>
    );
}
