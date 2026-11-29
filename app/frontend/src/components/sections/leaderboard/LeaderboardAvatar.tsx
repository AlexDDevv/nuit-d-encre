import GlassAvatar from "@/components/UI/GlassAvatar";
import { cn } from "@/lib/utils";
import { monogram } from "@/lib/leaderboard";
import { LeaderboardAvatarProps } from "@/types/types";

/**
 * Médaillon d'un lecteur classé, cerclé de verre : son avatar, sinon son
 * monogramme en serif sur fond brun doré. Taille donnée par l'appelant.
 */
export default function LeaderboardAvatar({
    userName,
    avatar,
    className,
    spin,
}: LeaderboardAvatarProps) {
    return (
        <span aria-hidden="true" className="contents">
            <GlassAvatar
                spin={spin}
                className={cn("font-quote font-medium", className)}
                face={
                    avatar ? (
                        <img
                            src={avatar}
                            alt=""
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <span className="bg-secondary text-secondary-foreground grid h-full w-full place-items-center">
                            {monogram(userName)}
                        </span>
                    )
                }
            />
        </span>
    );
}
