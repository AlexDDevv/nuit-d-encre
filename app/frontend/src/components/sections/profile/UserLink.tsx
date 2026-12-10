import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { Link } from "react-router-dom";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import { cn } from "@/lib/utils";
import { UserLinkProps } from "@/types/types";

/**
 * Lien réutilisable vers le profil public d'un lecteur : avatar (ou
 * initiales) + nom, cliquable vers /profil/:id. Point d'entrée social.
 */
export default function UserLink({
    id,
    userName,
    avatar,
    size = "md",
    className,
}: UserLinkProps) {
    const box = size === "sm" ? "h-8 w-8 text-sm" : "h-12 w-12 text-lg";

    const content = (
        <>
            <ReaderAvatar
                userName={userName}
                avatar={avatar}
                tone="gold"
                spin="hover"
                className={cn("shrink-0", box)}
            />
            <span className="text-foreground group-hover:text-primary font-title min-w-0 truncate text-sm font-medium transition-colors">
                {userName}
            </span>
        </>
    );

    // Contributeur anonymisé (compte supprimé) : pas de lien vers un profil inexistant.
    if (!id) {
        return (
            <TruncatedTooltip>
                <span
                    className={cn(
                        "inline-flex max-w-full items-center gap-2.5 rounded-full opacity-80",
                        className,
                    )}
                >
                    {content}
                </span>
            </TruncatedTooltip>
        );
    }

    return (
        <TruncatedTooltip>
            <Link
                to={`/profil/${id}`}
                className={cn(
                    "group inline-flex max-w-full items-center gap-2.5 rounded-full",
                    "focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-2",
                    className,
                )}
            >
                {content}
            </Link>
        </TruncatedTooltip>
    );
}
