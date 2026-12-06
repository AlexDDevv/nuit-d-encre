import { ReactNode } from "react";

/**
 * Page du catalogue (Livres, Auteurs) : titre, mot d'accueil et commandes de
 * recherche en tête, calés en haut, puis la grille. L'en-tête ne dépend
 * d'aucune donnée : la page et son squelette le rendent à l'identique, seule
 * la grille s'esquisse pendant le chargement.
 */
export default function CatalogPage({
    title,
    lead,
    controls,
    children,
}: {
    title: string;
    lead: string;
    controls: ReactNode;
    children: ReactNode;
}) {
    return (
        <section className="flex flex-1 flex-col items-center gap-20">
            <div className="flex w-full flex-col items-center gap-6">
                <h1 className="text-foreground font-quote text-center text-3xl font-medium sm:text-4xl">
                    {title}
                </h1>
                <p className="font-quote text-muted-foreground max-w-lg text-center text-base italic">
                    {lead}
                </p>
                <div className="mt-4 flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center sm:gap-5">
                    {controls}
                </div>
            </div>
            {children}
        </section>
    );
}
