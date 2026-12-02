import { useState } from "react";
import { FaQuoteLeft } from "react-icons/fa6";
import Button from "@/components/UI/Button/Button";
import SectionHairline from "@/components/sections/shared/SectionHairline";
import QuoteCard from "@/components/sections/quote/QuoteCard";
import QuoteFormDialog from "@/components/sections/quote/QuoteFormDialog";
import { useMyBookQuotes } from "@/hooks/quote/useQuotes";
import { MyQuotesProps, Quote } from "@/types/types";

/** Recueil du lecteur pour ce livre, citations « pour moi seul » comprises. */
export default function MyQuotes({ book }: MyQuotesProps) {
    const { quotes } = useMyBookQuotes(book.id);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Quote | undefined>();

    const open = (quote?: Quote) => {
        setEditing(quote);
        setFormOpen(true);
    };

    return (
        <div className="flex flex-col gap-3">
            <SectionHairline label="Mes citations" />
            {quotes.length > 0 && (
                <div className="flex flex-col gap-6">
                    {quotes.map((quote) => (
                        <QuoteCard key={quote.id} quote={quote} onEdit={open} />
                    ))}
                </div>
            )}
            <Button
                variant="text"
                size="sm"
                className="-ml-2.5 h-11 self-start px-2.5"
                leftIcon={<FaQuoteLeft aria-hidden="true" />}
                onClick={() => open()}
            >
                {quotes.length === 0
                    ? "Relever une première citation"
                    : "Ajouter une citation"}
            </Button>
            <QuoteFormDialog
                isOpen={formOpen}
                onClose={() => setFormOpen(false)}
                book={book}
                quote={editing}
            />
        </div>
    );
}
