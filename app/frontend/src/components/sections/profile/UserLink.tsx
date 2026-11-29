import { Link } from "react-router-dom";
import GlassAvatar from "@/components/UI/GlassAvatar";
import { cn } from "@/lib/utils";
import { UserLinkProps } from "@/types/types";

/**
 * Lien réutilisable vers le profil public d'un lecteur : monogramme
 * (ou avatar) + nom, cliquable vers /profil/:id. Point d'entrée social.
 */
export default function UserLink({
    id,
    userName,
    avatar,
    size = "md",
    className,
}: UserLinkProps) {
    const initials = userName.slice(0, 2).toUpperCase();
    const box = size === "sm" ? "h-8 w-8 text-sm" : "h-12 w-12 text-lg";

    const content = (
        <>
            <GlassAvatar
                spin="hover"
                className={cn("font-quote leading-none", box)}
                face={
                    avatar ? (
                        <img
                            src={avatar}
                            alt=""
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <span
                            className={cn(
                                "text-primary grid h-full w-full place-items-center",
                                "bg-[radial-gradient(circle_at_32%_26%,hsl(43_30%_31%),hsl(20_3%_13%)_82%)]",
                            )}
                        >
                            {initials}
                        </span>
                    )
                }
            />
            <span className="text-foreground group-hover:text-primary font-title text-sm font-medium transition-colors">
                {userName}
            </span>
        </>
    );

    // Contributeur anonymisé (compte supprimé) : pas de lien vers un profil inexistant.
    if (!id) {
        return (
            <span
                className={cn(
                    "inline-flex items-center gap-2.5 rounded-full opacity-80",
                    className,
                )}
            >
                {content}
            </span>
        );
    }

    return (
        <Link
            to={`/profil/${id}`}
            className={cn(
                "group inline-flex items-center gap-2.5 rounded-full",
                "focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-2",
                className,
            )}
        >
            {content}
        </Link>
    );
}
