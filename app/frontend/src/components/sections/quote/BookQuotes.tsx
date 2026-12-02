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
import { useBookQuotes, useMyBookQuotes } from "@/hooks/quote/useQuotes";
import { BookQuotesProps, Quote, QuoteTab } from "@/types/types";

const SORT_OPTIONS: { value: QuoteTab; label: string }[] = [
    { value: "LIKES", label: "Les plus aimées" },
    { value: "RECENT", label: "Récentes" },
];
const MINE_OPTION: { value: QuoteTab; label: string } = {
    value: "MINE",
    label: "Mes citations",
};

/** Section « Les citations » de la fiche livre : vitrine des lecteurs. */
export default function BookQuotes({ book }: BookQuotesProps) {
    const { user } = useAuthContext();
    const location = useLocation();
    const [tab, setTab] = useState<QuoteTab>("LIKES");
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Quote | undefined>();
    // « Mes citations » : mon recueil pour ce livre, « pour moi seul »
    // compris ; l'onglet n'apparaît qu'à partir d'une citation.
    const { quotes: myQuotes } = useMyBookQuotes(user ? book.id : "");
    const hasMine = myQuotes.length > 0;
    const activeTab = tab === "MINE" && !hasMine ? "LIKES" : tab;
    const showingMine = activeTab === "MINE";
    const {
        quotes: bookQuotes,
        total,
        loading,
        loadMore,
        hasMore,
    } = useBookQuotes(book.id, activeTab === "RECENT" ? "RECENT" : "LIKES");
    const quotes = showingMine ? myQuotes : bookQuotes;
    const tabOptions = hasMine ? [...SORT_OPTIONS, MINE_OPTION] : SORT_OPTIONS;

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

            {(total > 1 || hasMine) && (
                <SegmentedTabs
                    ariaLabel="Afficher les citations"
                    options={tabOptions}
                    value={activeTab}
                    onChange={setTab}
                    className="no-scrollbar mb-6 w-fit max-w-full overflow-x-auto"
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
                <div className="flex flex-col gap-6">
                    {quotes.map((quote) => (
                        <QuoteCard
                            key={quote.id}
                            quote={quote}
                            onEdit={openEdit}
                        />
                    ))}
                </div>
            )}

            {hasMore && !showingMine && (
                <div className="mt-6 flex justify-center">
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
