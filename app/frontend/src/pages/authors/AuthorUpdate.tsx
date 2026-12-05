import PageTitle from "@/components/UI/PageTitle";
import AuthorForm from "@/components/sections/author/AuthorForm";
import { Helmet } from "react-helmet-async";

export default function AuthorUpdate() {
    return (
        <>
            {/* Update of the metadata */}
            <PageTitle>Modifier un auteur</PageTitle>
            <Helmet>
                <meta
                    name="description"
                    content="Page pour modifier un auteur sur le site Nuit d'Encre."
                />
                <meta name="robots" content="noindex, nofollow" />
                {/* Open Graph */}
                <meta
                    property="og:title"
                    content="Modifier un auteur sur Nuit d'Encre"
                />
                <meta
                    property="og:description"
                    content="Page pour modifier un auteur sur le site Nuit d'Encre."
                />
                <meta property="og:type" content="website" />
                {/* Twitter Card */}
                <meta name="twitter:card" content="summary" />
                <meta
                    name="twitter:title"
                    content="Modifier un auteur sur Nuit d'Encre"
                />
                <meta
                    name="twitter:description"
                    content="Page pour modifier un auteur sur le site Nuit d'Encre."
                />
            </Helmet>
            <div className="mx-auto flex w-full max-w-3xl flex-col items-center">
                <AuthorForm />
            </div>
        </>
    );
}
