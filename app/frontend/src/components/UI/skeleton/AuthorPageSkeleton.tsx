import CatalogPage from "@/components/sections/shared/CatalogPage";
import { AUTHORS_INTRO } from "@/components/sections/shared/catalog";
import AuthorCardSkeleton from "./AuthorCardSkeleton";
import { Skeleton } from "./Skeleton";

/**
 * Page Auteurs en chargement (code de la page) : titre réel, recherche et
 * grille esquissées (la vraie recherche se monte avec la page).
 */
export default function AuthorPageSkeleton() {
    return (
        <CatalogPage
            {...AUTHORS_INTRO}
            controls={
                <Skeleton className="h-10 w-full rounded-lg sm:max-w-md" />
            }
        >
            <AuthorCardSkeleton />
        </CatalogPage>
    );
}
