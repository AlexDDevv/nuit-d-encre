import Passage from "@/components/sections/shared/Passage";
import { Link } from "react-router-dom";
import { LuLock, LuPencil, LuTrash2 } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import UserLink from "@/components/sections/profile/UserLink";
import { HiddenPassage } from "@/components/sections/shared/spoiler/SpoilerText";
import QuoteLikeButton from "@/components/sections/quote/QuoteLikeButton";
import ReportButton from "@/components/sections/moderation/ReportButton";
import ModeratedNote from "@/components/sections/moderation/ModeratedNote";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useQuoteMutations } from "@/hooks/quote/useQuoteMutations";
import { useToast } from "@/hooks/toast/useToast";
import { cn, bookPath } from "@/lib/utils";
import { parseGraphQLError } from "@/utils/graphql-error";
import { QuoteCardProps } from "@/types/types";

/** Citation : passage (flouté si spoiler), page, auteur, likes et actions. */
export default function QuoteCard({ quote, onEdit, showBook }: QuoteCardProps) {
    const { user } = useAuthContext();
    const { deleteQuote } = useQuoteMutations();
    const { showToast } = useToast();
    const canDelete = quote.isMine || user?.role === "admin";

    const handleDelete = async () => {
        try {
            await deleteQuote(quote.id);
            showToast({ type: "success", title: "Citation supprimée" });
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "deleteQuote",
            );
            showToast({ type: "error", title, description });
        }
    };

    return (
        <article
            className={cn(
                "flex flex-col gap-3.5 rounded-xl border-2 p-5",
                quote.isMine
                    ? "border-primary/45 bg-secondary/18"
                    : "border-border bg-card/60",
            )}
        >
            {quote.moderationReason && (
                <ModeratedNote
                    targetType="QUOTE"
                    targetId={quote.id}
                    reason={quote.moderationReason}
                    ownerId={quote.author?.id}
                />
            )}
            {showBook && (
                <Link
                    to={`${bookPath(quote.book)}#citations`}
                    className="font-quote text-gold-muted self-start text-sm italic underline-offset-4 hover:underline"
                >
                    {quote.book.title}
                </Link>
            )}
            <Passage
                className={cn(
                    "pl-4 text-lg not-italic leading-relaxed",
                    quote.moderationReason
                        ? "text-foreground/60"
                        : "text-foreground/90",
                )}
            >
                «&nbsp;
                {quote.hasSpoiler ? (
                    <HiddenPassage value={quote.text} />
                ) : (
                    quote.text
                )}
                &nbsp;»
            </Passage>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {!showBook && (
                    <UserLink
                        id={quote.author?.id}
                        userName={quote.author?.userName ?? "Lecteur supprimé"}
                        avatar={quote.author?.avatar}
                        size="sm"
                    />
                )}
                {quote.page != null && (
                    <span className="text-muted-foreground font-mono text-xs">
                        p. {quote.page}
                    </span>
                )}
                {quote.isPrivate && (
                    <span className="text-gold-muted text-xxs tracking-label inline-flex items-center gap-1 font-mono uppercase">
                        <LuLock size={11} aria-hidden="true" />
                        Pour moi seul
                    </span>
                )}
                <span className="ml-auto flex items-center gap-1">
                    <QuoteLikeButton quote={quote} />
                    {!quote.isMine &&
                        !quote.isPrivate &&
                        !quote.moderationReason && (
                            <ReportButton
                                target={{
                                    targetType: "QUOTE",
                                    targetId: quote.id,
                                    summary: `La citation de ${quote.author?.userName ?? "Lecteur supprimé"} tirée de ${quote.book.title}`,
                                }}
                                ownerId={quote.author?.id}
                            />
                        )}
                    {quote.isMine && onEdit && (
                        <Button
                            variant="secondary"
                            size="icon"
                            onClick={() => onEdit(quote)}
                            ariaLabel="Modifier ma citation"
                            icon={<LuPencil />}
                        />
                    )}
                    {canDelete && (
                        <Button
                            variant="destructive"
                            size="icon"
                            onClick={handleDelete}
                            ariaLabel={
                                quote.isMine
                                    ? "Supprimer ma citation"
                                    : "Supprimer cette citation (admin)"
                            }
                            icon={<LuTrash2 />}
                        />
                    )}
                </span>
            </div>
        </article>
    );
}
