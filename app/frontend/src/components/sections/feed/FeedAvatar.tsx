import GlassAvatar from "@/components/UI/GlassAvatar";
import { cn } from "@/lib/utils";
import { FeedAvatarProps } from "@/types/types";

const TONE_MONOGRAM = {
    gold: "from-primary/20 text-primary",
    deep: "from-secondary/45 text-secondary-foreground",
} as const;

/**
 * Médaillon de l'acteur posé sur le filet du fil, cerclé de verre : avatar
 * s'il existe, sinon monogramme doré (abonnements) ou profond (découverte /
 * communauté).
 */
export default function FeedAvatar({
    userName,
    avatar,
    tone = "gold",
    className,
}: FeedAvatarProps) {
    const initials = userName
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    return (
        <span aria-hidden="true" className="contents">
            <GlassAvatar
                spin="hover"
                className={cn(
                    "bg-background font-title relative z-10 h-11 w-11 text-base font-black",
                    className,
                )}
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
                                "bg-linear-to-b grid h-full w-full place-items-center to-transparent",
                                TONE_MONOGRAM[tone],
                            )}
                        >
                            {initials}
                        </span>
                    )
                }
            />
        </span>
    );
}
