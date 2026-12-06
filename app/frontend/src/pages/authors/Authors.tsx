import PageTitle from "@/components/UI/PageTitle";
import AuthorCard from "@/components/sections/author/AuthorCard/AuthorCard";
import SearchAuthor from "@/components/sections/author/SearchAuthor";
import Pagination from "@/components/UI/Pagination";
import AuthorCardSkeleton from "@/components/UI/skeleton/AuthorCardSkeleton";
import { useAuthorsData } from "@/hooks/author/useAuthorsData";
import { AuthorCardProps } from "@/types/types";
import { Helmet } from "react-helmet-async";
import { useSearchParams } from "react-router-dom";
import CatalogPage from "@/components/sections/shared/CatalogPage";
import {
    AUTHORS_INTRO,
    CATALOG_GRID,
} from "@/components/sections/shared/catalog";
import { cn } from "@/lib/utils";

export default function Authors() {
    const {
        authors,
        isLoadingAuthors,
        totalCount,
        currentPage,
        setCurrentPage,
        PER_PAGE,
    } = useAuthorsData({ mode: "home" });
    const [searchParams] = useSearchParams();
    const isSearching = Boolean(searchParams.get("search"));

    return (
        <>
            {/* Update of the metadata */}
            <PageTitle>Auteurs</PageTitle>
            <Helmet>
                <meta
                    name="description"
                    content="Page des auteurs enregistrés sur le site Nuit d'Encre."
                />
                <meta name="robots" content="noindex, nofollow" />
                {/* Open Graph */}
                <meta
                    property="og:title"
                    content="Auteurs enregistrés sur Nuit d'Encre"
                />
                <meta
                    property="og:description"
                    content="Page des auteurs enregistrés sur le site Nuit d'Encre."
                />
                <meta property="og:type" content="website" />
                {/* Twitter Card */}
                <meta name="twitter:card" content="summary" />
                <meta
                    name="twitter:title"
                    content="Auteurs enregistrés sur Nuit d'Encre"
                />
                <meta
                    name="twitter:description"
                    content="Page des auteurs enregistrés sur le site Nuit d'Encre."
                />
            </Helmet>
            <CatalogPage {...AUTHORS_INTRO} controls={<SearchAuthor />}>
                {isLoadingAuthors ? (
                    <AuthorCardSkeleton />
                ) : totalCount === 0 ? (
                    <div className="flex w-full items-center justify-center">
                        <p className="text-foreground text-center text-xl font-medium">
                            {isSearching
                                ? "Aucun auteur ne correspond à cette recherche."
                                : "Aucun auteur n'a encore été enregistré..."}
                        </p>
                    </div>
                ) : (
                    <div className={cn("stagger-in", CATALOG_GRID)}>
                        {authors.map((author: AuthorCardProps) => (
                            <AuthorCard
                                key={author.id}
                                id={author.id}
                                firstname={author.firstname}
                                lastname={author.lastname}
                                isIncomplete={author.isIncomplete}
                                nationality={author.nationality}
                                bookCount={author.bookCount}
                                birthDate={author.birthDate}
                                biography={author.biography}
                                wikipediaUrl={author.wikipediaUrl}
                                officialWebsite={author.officialWebsite}
                            />
                        ))}
                    </div>
                )}
                <Pagination
                    className="mx-auto my-0 w-max"
                    currentPage={currentPage}
                    totalCount={totalCount}
                    perPage={PER_PAGE.home}
                    onPageChange={setCurrentPage}
                />
            </CatalogPage>
        </>
    );
}
