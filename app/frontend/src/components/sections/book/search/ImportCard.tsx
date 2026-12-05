import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { Link } from "react-router-dom";
import { FaArrowUpRightFromSquare } from "react-icons/fa6";
import { cn } from "@/lib/utils";
import { interactiveCardShell } from "@/components/UI/cardShell";
import { getSourceLabel } from "@/lib/filterMaps";
import { BookSearchResult } from "@/types/types";
import ExternalFallback from "./ExternalFallback";

type ImportCardProps = {
    result: BookSearchResult;
};

/**
 * Carte d'un résultat EXTERNE (importable). Même design overlay que la carte du
 * catalogue (couverture plein cadre, titre/auteur en superposition) mais signalée
 * comme « pas encore à nous » : bordure pointillée dorée, chip de source et
 * couverture désaturée. La carte mène à la page d'aperçu où se fait l'import.
 */
export default function ImportCard({ result }: ImportCardProps) {
    const to = `/books/preview/${result.isbn13}`;
    const author = result.author ?? "";
    const source = getSourceLabel(result.source);
    const ariaLabel = `Importer ${result.title}${
        author ? ` par ${author}` : ""
    } - résultat externe via ${source}`;

    return (
        // Bulle du titre entier s'il est coupé, au survol de la carte comme au focus.
        <TruncatedTooltip content={result.title}>
            <Link
                to={to}
                aria-label={ariaLabel}
                className={cn(
                    interactiveCardShell,
                    "border-primary/35 aspect-2/3 block border-dashed",
                )}
            >
                {/* couverture désaturée plein cadre (pas encore à nous) */}
                <div className="bg-background absolute inset-0">
                    {result.coverUrl ? (
                        <img
                            src={result.coverUrl}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover brightness-[.82] contrast-[.96] saturate-[.7] transition-transform duration-500 group-hover:scale-[1.06]"
                        />
                    ) : (
                        <ExternalFallback source={source} />
                    )}
                </div>

                {/* voile dégradé pour la lisibilité du texte */}
                <div className="cover-scrim pointer-events-none absolute inset-0" />

                {/* voile parchemin discret (signale « externe ») */}
                {result.coverUrl && (
                    <div className="bg-gold-muted/10 pointer-events-none absolute inset-0" />
                )}

                {/* chip source */}
                <span className="text-primary/90 border-primary/30 py-0.75 font-body text-xxs bg-ink/82 absolute left-2 top-2 z-10 inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 font-bold tracking-wide backdrop-blur-sm">
                    <FaArrowUpRightFromSquare size={9} aria-hidden="true" />
                    {source}
                </span>

                {/* contenu en bas */}
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-3.5">
                    <h3 className="text-foreground font-title text-shadow-legible line-clamp-2 font-medium leading-snug">
                        {result.title}
                    </h3>
                    {author && (
                        <p className="text-foreground/70 font-body text-xs">
                            {author}
                        </p>
                    )}
                    {/* méta révélée au survol / focus, affichée d'office sans survol */}
                    {result.year != null && (
                        <div className="touch:grid-rows-[1fr] touch:opacity-100 grid grid-rows-[0fr] opacity-0 transition-all duration-300 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100 group-hover:grid-rows-[1fr] group-hover:opacity-100">
                            <div className="overflow-hidden">
                                <p className="text-foreground/60 font-body pt-1.5 text-xs">
                                    {result.year}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </Link>
        </TruncatedTooltip>
    );
}
