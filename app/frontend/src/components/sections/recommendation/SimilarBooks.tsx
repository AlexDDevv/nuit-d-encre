import BookCard from "@/components/sections/book/BookCard/BookCard";
import DiscoverySection from "@/components/sections/shared/DiscoverySection";
import { useSimilarBooks } from "@/hooks/recommendation/useRecommendations";
import { SimilarBooksProps } from "@/types/types";

/** Fiche livre : livres de la même catégorie, après « Du même auteur ». */
export default function SimilarBooks({
    bookId,
    categoryName,
}: SimilarBooksProps) {
    const { books, loading, error, refetch } = useSimilarBooks(bookId);

    return (
        <DiscoverySection
            kicker="Dans le même rayon"
            title={`Dans la même catégorie - ${categoryName}`}
            loading={loading}
            error={error}
            onRetry={() => void refetch()}
            isEmpty={books.length === 0}
            subject="les livres du même rayon"
        >
            {books.map((book) => (
                <BookCard key={book.id} book={book} className="w-full" />
            ))}
        </DiscoverySection>
    );
}
