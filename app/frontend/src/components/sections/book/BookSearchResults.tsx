import { FaMagnifyingGlass } from "react-icons/fa6";
import {
    BookCardData,
    BookSearchResult,
    BookSearchResultsProps,
} from "@/types/types";
import BookCard from "@/components/sections/book/BookCard/BookCard";
import ImportCard from "@/components/sections/book/search/ImportCard";
import SearchSectionHeading from "@/components/sections/book/search/SearchSectionHeading";
import { Button } from "@/components/UI/Button";

const GRID =
    "stagger-in grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5";

/** Adapte un résultat DB (plat) vers la forme attendue par la carte d'accueil. */
function toBookCardData(result: BookSearchResult): BookCardData {
    const [firstname, ...rest] = (result.author ?? "").trim().split(" ");
    return {
        id: result.id ?? "",
        title: result.title,
        author: {
            id: result.authorId ?? "",
            firstname: firstname ?? "",
            lastname: rest.join(" "),
        },
        isIncomplete: result.isIncomplete,
        coverUrl: result.coverUrl,
        publishedYear: result.year,
        format: result.format,
        category: result.category
            ? { id: "", name: result.category }
            : undefined,
        averageRating: result.averageRating,
        reviewCount: result.reviewCount,
        isInLibrary: result.isInLibrary,
    };
}

function SkeletonGrid({ count }: { count: number }) {
    return (
        <div className={GRID}>
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className="bg-card border-border aspect-2/3 animate-pulse rounded-xl border-2"
                />
            ))}
        </div>
    );
}

export default function BookSearchResults({
    dbResults,
    dbTotal,
    hasMore,
    onLoadMore,
    isLoadingMore,
    externalResults,
    isSearchingDb,
    isSearchingExternal,
    hasError,
    query,
}: BookSearchResultsProps) {
    if (isSearchingDb) {
        return (
            <div className="w-full">
                <SkeletonGrid count={10} />
            </div>
        );
    }

    if (hasError) {
        return (
            <div className="flex w-full items-center justify-center py-10">
                <p className="text-error text-xl font-medium">
                    La recherche a échoué. Réessayez dans un instant.
                </p>
            </div>
        );
    }

    const hasResults = dbResults.length > 0 || externalResults.length > 0;

    if (!hasResults && !isSearchingExternal) {
        return (
            <div className="mx-auto max-w-md py-20 text-center">
                <span className="bg-muted/50 ring-primary/20 mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full ring-1">
                    <FaMagnifyingGlass
                        size={20}
                        className="text-primary/60"
                        aria-hidden="true"
                    />
                </span>
                <h2 className="text-foreground font-title text-xl font-bold">
                    Aucun ouvrage trouvé
                </h2>
                <p className="text-muted-foreground font-quote mt-2 italic">
                    {query
                        ? `Rien pour « ${query} », ni dans vos rayons ni au-dehors.`
                        : "Aucun résultat, ni dans vos rayons ni au-dehors."}
                </p>
            </div>
        );
    }

    return (
        <div className="w-full">
            {dbResults.length > 0 && (
                <section className="mb-16">
                    <SearchSectionHeading
                        kicker="Déjà dans vos rayons"
                        title="Dans Nuit d'Encre"
                        count={`${dbTotal} ouvrage${dbTotal > 1 ? "s" : ""}`}
                    />
                    <div className={GRID}>
                        {dbResults.map((result, i) => (
                            <BookCard
                                key={result.id ?? result.isbn13 ?? i}
                                book={toBookCardData(result)}
                                className="w-full"
                            />
                        ))}
                    </div>
                    {hasMore && (
                        <div className="mt-8 flex justify-center">
                            <Button
                                variant="outline"
                                onClick={onLoadMore}
                                loading={isLoadingMore}
                                disabled={isLoadingMore}
                            >
                                Voir plus
                            </Button>
                        </div>
                    )}
                </section>
            )}

            {isSearchingExternal ? (
                <section aria-busy="true">
                    <SearchSectionHeading
                        kicker="Trouvés au-dehors"
                        title="Résultats externes"
                        note="Recherche en cours dans nos sources partenaires…"
                    />
                    <SkeletonGrid count={5} />
                </section>
            ) : (
                externalResults.length > 0 && (
                    <section>
                        <SearchSectionHeading
                            kicker="Trouvés au-dehors"
                            title="Résultats externes"
                            count={`${externalResults.length} à importer`}
                            note="Ces ouvrages ne figurent pas encore dans Nuit d'Encre. Importez-les depuis nos sources partenaires pour les ajouter à votre catalogue."
                        />
                        <div className={GRID}>
                            {externalResults.map((result, i) => (
                                <ImportCard
                                    key={result.isbn13 ?? i}
                                    result={result}
                                />
                            ))}
                        </div>
                    </section>
                )
            )}
        </div>
    );
}
