import AuthorCard from "@/components/sections/author/AuthorCard/AuthorCard";
import DiscoverySection from "@/components/sections/shared/DiscoverySection";
import { useSimilarAuthors } from "@/hooks/recommendation/useRecommendations";
import { SimilarAuthorsProps } from "@/types/types";

/** Fiche auteur : auteurs de la même catégorie dominante. */
export default function SimilarAuthors({ authorId }: SimilarAuthorsProps) {
    const { authors, loading, error, refetch } = useSimilarAuthors(authorId);

    return (
        <DiscoverySection
            kicker="Dans la même veine"
            title="Auteurs proches"
            loading={loading}
            error={error}
            onRetry={() => void refetch()}
            isEmpty={authors.length === 0}
            subject="les auteurs proches"
            itemClassName="w-52"
        >
            {authors.map((author) => (
                <AuthorCard key={author.id} {...author} />
            ))}
        </DiscoverySection>
    );
}
