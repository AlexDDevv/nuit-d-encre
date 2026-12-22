import Card from "@/components/UI/Card";
import { useState } from "react";
import SectionSkeleton from "@/components/UI/skeleton/SectionSkeleton";
import { LuQuote } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import QuoteCard from "@/components/sections/quote/QuoteCard";
import QuoteFormDialog from "@/components/sections/quote/QuoteFormDialog";
import { useUserQuotes } from "@/hooks/quote/useQuotes";
import { ProfileQuotesProps, Quote } from "@/types/types";
import { SectionHeading } from "./ProfileUI";

/**
 * Citations d'un lecteur : ses passages publics pour un visiteur, tout son
 * recueil (« pour moi seul » compris) pour lui-même.
 */
export default function ProfileQuotes({
    userId,
    isOwnProfile,
}: ProfileQuotesProps) {
    const { quotes, total, loading, loadMore, hasMore } = useUserQuotes(userId);
    const [editing, setEditing] = useState<Quote | undefined>();

    return (
        <section className="fade-up">
            <SectionHeading icon={LuQuote}>
                {total > 0 ? `Citations (${total})` : "Citations"}
            </SectionHeading>
            {loading && quotes.length === 0 ? (
                <SectionSkeleton label="Chargement des citations" />
            ) : quotes.length === 0 ? (
                <Card className="p-5 md:p-6">
                    <p className="text-muted-foreground/75 font-quote py-6 text-center text-base italic">
                        {isOwnProfile
                            ? "Aucune citation relevée : depuis la fiche d'un livre ou votre carnet, gardez un passage qui vous a marqué."
                            : "Aucune citation relevée pour le moment."}
                    </p>
                </Card>
            ) : (
                <div className="flex flex-col gap-4">
                    {quotes.map((quote) => (
                        <QuoteCard
                            key={quote.id}
                            quote={quote}
                            onEdit={setEditing}
                            showBook
                        />
                    ))}
                    {hasMore && (
                        <Button
                            variant="secondary"
                            className="self-center"
                            onClick={loadMore}
                            loading={loading}
                        >
                            Voir plus
                        </Button>
                    )}
                </div>
            )}
            {editing && (
                <QuoteFormDialog
                    isOpen
                    onClose={() => setEditing(undefined)}
                    book={{
                        id: editing.book.id,
                        title: editing.book.title,
                        pageCount: editing.book.pageCount,
                    }}
                    quote={editing}
                />
            )}
        </section>
    );
}
