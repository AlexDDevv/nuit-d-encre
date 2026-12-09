import { Link } from "react-router-dom";
import { IconType } from "react-icons";
import { FaHeart } from "react-icons/fa6";
import {
    LuEyeOff,
    LuMessageSquare,
    LuThumbsUp,
    LuUser,
    LuUserPlus,
} from "react-icons/lu";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import Passage from "@/components/sections/shared/Passage";
import SpoilerText from "@/components/sections/shared/spoiler/SpoilerText";
import { linkedCardShell, stretchedLink } from "@/components/UI/cardShell";
import { notificationHref } from "@/lib/notification";
import { formatRelativeDate } from "@/lib/profileActivity";
import { cn } from "@/lib/utils";
import { NotificationRowProps, NotificationType } from "@/types/types";

const TYPE_META: Record<NotificationType, { icon: IconType; label: string }> = {
    NEW_FOLLOWER: { icon: LuUserPlus, label: "Abonnement" },
    REVIEW_COMMENT: { icon: LuMessageSquare, label: "Commentaire" },
    REVIEW_HELPFUL: { icon: LuThumbsUp, label: "Vote utile" },
    QUOTE_LIKED: { icon: FaHeart, label: "Citation aimée" },
};

/** « Un lecteur », « 4 lecteurs » : votants et likeurs restent anonymes. */
const readers = (count: number) =>
    count > 1 ? `${count} lecteurs` : "Un lecteur";

/**
 * Une notification : avatar de l'abonné ou du commentateur (médaillon anonyme
 * pour les votes et les likes), phrase, extrait, type et date. Toute la ligne
 * mène à sa cible ; sur la page, le nom de l'acteur mène aussi à son profil.
 */
export default function NotificationRow({
    notification: n,
    variant,
}: NotificationRowProps) {
    const panel = variant === "panel";
    const { icon: TypeIcon, label } = TYPE_META[n.type];
    const plural = n.actorCount > 1;
    const who = n.actor?.userName ?? readers(n.actorCount);

    const verb = {
        NEW_FOLLOWER: " vous suit désormais",
        REVIEW_COMMENT: " a commenté votre critique de ",
        REVIEW_HELPFUL: `${plural ? " ont" : " a"} trouvé votre critique de `,
        QUOTE_LIKED: `${plural ? " ont" : " a"} aimé votre citation de `,
    }[n.type];
    const tail = n.type === "REVIEW_HELPFUL" ? " utile" : "";
    const sentence = `${who}${verb}${n.book?.title ?? ""}${tail}`;
    const when = formatRelativeDate(n.occurredAt);

    return (
        <article
            className={cn(
                linkedCardShell,
                "flex-row items-start justify-start gap-3 hover:scale-100",
                panel
                    ? "border-hairline rounded-none border-0 border-t px-4 py-3.5"
                    : "px-3.5 py-3.5",
                n.isNew && "bg-primary/[0.045]",
            )}
        >
            <span aria-hidden="true" className="relative shrink-0">
                {n.actor ? (
                    <ReaderAvatar
                        userName={n.actor.userName}
                        avatar={n.actor.avatar}
                        className="size-10 text-sm"
                    />
                ) : (
                    <span className="bg-secondary/30 ring-primary/25 text-muted-foreground grid size-10 place-items-center rounded-full ring-1">
                        <LuUser size={18} />
                    </span>
                )}
                <span className="bg-card border-border text-primary absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full border">
                    <TypeIcon size={10} />
                </span>
            </span>

            <div className="min-w-0 flex-1 pr-4">
                <p className="text-foreground/85 font-body text-sm leading-snug">
                    <Link
                        to={notificationHref(n)}
                        aria-label={`${n.isNew ? "Nouveau. " : ""}${sentence}, ${when}`}
                        className={stretchedLink}
                    />
                    {n.actor && !panel ? (
                        <Link
                            to={`/profil/${n.actor.id}`}
                            className="text-primary focus-visible:ring-primary/70 relative z-10 font-bold underline-offset-4 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2"
                        >
                            {who}
                        </Link>
                    ) : (
                        <strong
                            className={cn(
                                "font-bold",
                                n.actor ? "text-primary" : "text-foreground/85",
                            )}
                        >
                            {who}
                        </strong>
                    )}
                    {verb}
                    {n.book && (
                        <TruncatedTooltip content={n.book.title}>
                            <cite className="font-quote inline-block max-w-full truncate align-bottom text-base">
                                {n.book.title}
                            </cite>
                        </TruncatedTooltip>
                    )}
                    {tail}
                </p>

                {n.commentExcerpt && (
                    <Passage
                        className={cn(
                            "mt-1.5 text-sm",
                            panel ? "line-clamp-2" : "line-clamp-3",
                        )}
                    >
                        <SpoilerText text={n.commentExcerpt} masked />
                    </Passage>
                )}
                {n.type === "QUOTE_LIKED" &&
                    (n.quoteHasSpoiler ? (
                        <p className="text-muted-foreground mt-1.5 flex items-center gap-1.5 text-xs">
                            <LuEyeOff aria-hidden="true" size={13} />
                            Citation masquée · spoiler
                        </p>
                    ) : (
                        n.quoteExcerpt && (
                            <Passage
                                className={cn(
                                    "mt-1.5 text-sm",
                                    panel ? "line-clamp-2" : "line-clamp-3",
                                )}
                            >
                                « {n.quoteExcerpt} »
                            </Passage>
                        )
                    ))}

                <p className="mt-1.5 flex items-center gap-2">
                    <span className="font-title text-xxs tracking-label text-primary/65 font-bold uppercase">
                        {label}
                    </span>
                    <span
                        aria-hidden="true"
                        className="text-muted-foreground/40"
                    >
                        ·
                    </span>
                    <time
                        dateTime={n.occurredAt}
                        className="text-muted-foreground font-body text-xs"
                    >
                        {when}
                    </time>
                </p>
            </div>

            {n.isNew && (
                <span
                    aria-hidden="true"
                    className="bg-primary shadow-glow-gold-soft absolute right-4 top-5 size-2 rounded-full"
                />
            )}
        </article>
    );
}
