import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { FaQuoteLeft } from "react-icons/fa6";
import { LuPlus } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import EmptyStateCard from "@/components/UI/EmptyStateCard";
import SegmentedTabs from "@/components/UI/SegmentedTabs";
import SectionLead from "@/components/sections/book/detail/SectionLead";
import QuoteCard from "@/components/sections/quote/QuoteCard";
import QuoteFormDialog from "@/components/sections/quote/QuoteFormDialog";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useBookQuotes } from "@/hooks/quote/useQuotes";
import { BookQuotesProps, Quote, QuoteSort } from "@/types/types";

const SORT_OPTIONS: { value: QuoteSort; label: string }[] = [
    { value: "LIKES", label: "Les plus aimées" },
    { value: "RECENT", label: "Récentes" },
];

/** Section « Les citations » de la fiche livre : vitrine des lecteurs. */
export default function BookQuotes({ book }: BookQuotesProps) {
    const { user } = useAuthContext();
    const location = useLocation();
    const [sort, setSort] = useState<QuoteSort>("LIKES");
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Quote | undefined>();
    const { quotes, total, loading, loadMore, hasMore } = useBookQuotes(
        book.id,
        sort,
    );

    // Lien « #citations » (fil, profil) : la section n'existe qu'après le
    // chargement de la fiche, le navigateur ne peut pas y défiler seul.
    const sectionRef = useRef<HTMLElement>(null);
    const scrolledFor = useRef<string | null>(null);
    useEffect(() => {
        if (location.hash !== "#citations" || loading) return;
        if (scrolledFor.current === location.key) return;
        scrolledFor.current = location.key;
        sectionRef.current?.scrollIntoView({ block: "start" });
    }, [location.hash, location.key, loading]);

    const openCreate = () => {
        setEditing(undefined);
        setFormOpen(true);
    };
    const openEdit = (quote: Quote) => {
        setEditing(quote);
        setFormOpen(true);
    };

    return (
        <section id="citations" ref={sectionRef} className="scroll-mt-20">
            <SectionLead
                kicker="Les passages relevés"
                title={total > 0 ? `Citations (${total})` : "Citations"}
                right={
                    user ? (
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<LuPlus aria-hidden="true" />}
                            onClick={openCreate}
                        >
                            Ajouter
                        </Button>
                    ) : (
                        <Button
                            variant="text"
                            size="sm"
                            to={`/connexion?redirect=${encodeURIComponent(location.pathname)}`}
                        >
                            Se connecter pour citer
                        </Button>
                    )
                }
            />

            {total > 1 && (
                <SegmentedTabs
                    ariaLabel="Trier les citations"
                    options={SORT_OPTIONS}
                    value={sort}
                    onChange={setSort}
                    className="mb-5"
                />
            )}

            {!loading && quotes.length === 0 ? (
                <EmptyStateCard
                    icon={
                        <FaQuoteLeft
                            size={16}
                            className="text-primary/70"
                            aria-hidden="true"
                        />
                    }
                    title="Aucune citation pour l'instant."
                    description={
                        user
                            ? "Un passage vous a marqué ? Relevez-le pour les autres lecteurs."
                            : "Connectez-vous pour relever le premier passage."
                    }
                    align="center"
                />
            ) : (
                <div className="flex flex-col gap-4">
                    {quotes.map((quote) => (
                        <QuoteCard
                            key={quote.id}
                            quote={quote}
                            onEdit={openEdit}
                        />
                    ))}
                </div>
            )}

            {hasMore && (
                <div className="mt-5 flex justify-center">
                    <Button
                        variant="secondary"
                        onClick={loadMore}
                        loading={loading}
                    >
                        Voir plus
                    </Button>
                </div>
            )}

            <QuoteFormDialog
                isOpen={formOpen}
                onClose={() => setFormOpen(false)}
                book={book}
                quote={editing}
            />
        </section>
    );
}
