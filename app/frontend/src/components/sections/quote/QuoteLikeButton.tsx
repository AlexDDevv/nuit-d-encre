import { FaHeart, FaRegHeart } from "react-icons/fa6";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useQuoteMutations } from "@/hooks/quote/useQuoteMutations";
import { useToast } from "@/hooks/toast/useToast";
import { cn } from "@/lib/utils";
import { parseGraphQLError } from "@/utils/graphql-error";
import { QuoteLikeButtonProps } from "@/types/types";

/**
 * Like d'une citation. Compteur seul (non cliquable) pour un visiteur, pour
 * l'auteur et pour une citation privée : on n'aime pas sa propre citation.
 */
export default function QuoteLikeButton({ quote }: QuoteLikeButtonProps) {
    const { user } = useAuthContext();
    const { toggleLike, isLiking } = useQuoteMutations();
    const { showToast } = useToast();
    const interactive = !!user && !quote.isMine && !quote.isPrivate;
    const label = `${quote.likeCount} j'aime`;

    if (!interactive) {
        return quote.isPrivate ? null : (
            <span
                className="text-muted-foreground inline-flex min-h-11 items-center gap-1.5 font-mono text-xs"
                aria-label={label}
            >
                <FaRegHeart size={13} aria-hidden="true" />
                {quote.likeCount}
            </span>
        );
    }

    const handleClick = async () => {
        try {
            await toggleLike(quote.id);
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "likeQuote",
            );
            showToast({ type: "error", title, description });
        }
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            disabled={isLiking}
            aria-pressed={quote.likedByMe}
            aria-label={
                quote.likedByMe
                    ? `Retirer mon j'aime (${label})`
                    : `J'aime cette citation (${label})`
            }
            className={cn(
                "focus-visible:ring-ring inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md px-2 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-wait",
                quote.likedByMe
                    ? "text-ember"
                    : "text-muted-foreground hover:text-foreground",
            )}
        >
            {quote.likedByMe ? (
                <FaHeart size={13} aria-hidden="true" />
            ) : (
                <FaRegHeart size={13} aria-hidden="true" />
            )}
            {quote.likeCount}
        </button>
    );
}
