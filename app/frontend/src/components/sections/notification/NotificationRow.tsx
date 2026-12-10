import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { IconType } from "react-icons";
import { FaHeart } from "react-icons/fa6";
import {
    LuEyeOff,
    LuFlag,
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
import {
    TARGET_NOUNS,
    agree,
    reasonInSentence,
    reportOutcomeSentence,
    withArticle,
} from "@/lib/report";
import { formatRelativeDate } from "@/lib/profileActivity";
import { cn } from "@/lib/utils";
import {
    NotificationRowProps,
    NotificationType,
    ReaderNotification,
} from "@/types/types";

const TYPE_META: Record<NotificationType, { icon: IconType; label: string }> = {
    NEW_FOLLOWER: { icon: LuUserPlus, label: "Abonnement" },
    REVIEW_COMMENT: { icon: LuMessageSquare, label: "Commentaire" },
    REVIEW_HELPFUL: { icon: LuThumbsUp, label: "Vote utile" },
    QUOTE_LIKED: { icon: FaHeart, label: "Citation aimée" },
    REPORT_RESOLVED: { icon: LuFlag, label: "Signalement" },
    CONTENT_HIDDEN: { icon: LuEyeOff, label: "Modération" },
};

type ReaderNotificationType = Exclude<
    NotificationType,
    "REPORT_RESOLVED" | "CONTENT_HIDDEN"
>;

type Sentence = { before: string; title: string | null; after: string };

/**
 * Phrase d'une notification de modération : la décision au signaleur, le
 * motif à l'auteur. Personne n'y est nommé.
 */
function moderationSentence(n: ReaderNotification): Sentence {
    const type = n.targetType ?? "REVIEW";
    const title = n.book?.title ?? n.bookListName ?? null;
    if (n.type === "REPORT_RESOLVED") {
        const outcome = n.reportOutcome ?? "DISMISSED";
        if (outcome === "RESOLVED") {
            return {
                before: "La fiche ",
                title,
                after: " a été corrigée suite à votre signalement.",
            };
        }
        return {
            before: `Votre signalement d'${withArticle(type)}${title ? " sur " : ""}`,
            title: type === "BOOK" ? null : title,
            after: ` a été examiné : ${reportOutcomeSentence(type, outcome)}.`,
        };
    }
    const noun =
        type === "READING_NOTE" ? "note de carnet" : TARGET_NOUNS[type].label;
    const link = type === "REVIEW_COMMENT" ? " sur " : " de ";
    return {
        before: `Votre ${noun}${title ? (type === "BOOK_LIST" ? " " : link) : ""}`,
        title,
        after: ` a été ${agree(type, "masqué")} par la modération${
            n.moderationReason
                ? ` : ${reasonInSentence(n.moderationReason)}`
                : ""
        }.`,
    };
}

/** « Un lecteur », « 4 lecteurs » : votants et likeurs restent anonymes. */
const readers = (count: number) =>
    count > 1 ? `${count} lecteurs` : "Un lecteur";

/** Coque commune : carte-lien, médaillon, phrase, type et date, pastille. */
function RowFrame({
    n,
    panel,
    medallion,
    ariaLabel,
    children,
}: {
    n: ReaderNotification;
    panel: boolean;
    medallion: ReactNode;
    ariaLabel: string;
    children: ReactNode;
}) {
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
                {medallion}
            </span>

            <div className="min-w-0 flex-1 pr-4">
                <Link
                    to={notificationHref(n)}
                    aria-label={`${n.isNew ? "Nouveau. " : ""}${ariaLabel}, ${when}`}
                    className={stretchedLink}
                />
                {children}

                <p className="mt-1.5 flex items-center gap-2">
                    <span className="font-title text-xxs tracking-label text-primary/65 font-bold uppercase">
                        {TYPE_META[n.type].label}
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

/** Titre d'un livre ou d'une liste dans la phrase, coupé avec sa bulle. */
function CitedTitle({ title }: { title: string }) {
    return (
        <TruncatedTooltip content={title}>
            <cite className="font-quote inline-block max-w-full truncate align-bottom text-base">
                {title}
            </cite>
        </TruncatedTooltip>
    );
}

/**
 * Notification de modération : médaillon d'icône à la place d'un avatar
 * (drapeau pour le signaleur, œil barré pour l'auteur), phrase sans nom.
 */
function ModerationRow({ notification: n, variant }: NotificationRowProps) {
    const { icon: TypeIcon } = TYPE_META[n.type];
    const { before, title, after } = moderationSentence(n);
    const hidden = n.type === "CONTENT_HIDDEN";

    return (
        <RowFrame
            n={n}
            panel={variant === "panel"}
            ariaLabel={`${before}${title ?? ""}${after}`}
            medallion={
                <span
                    className={cn(
                        "grid size-10 place-items-center rounded-full ring-1",
                        hidden
                            ? "bg-warning-subtle text-warning ring-warning-border"
                            : "bg-secondary/30 text-primary ring-primary/25",
                    )}
                >
                    <TypeIcon size={17} />
                </span>
            }
        >
            <p className="text-foreground/85 font-body text-sm leading-snug">
                {before}
                {title && <CitedTitle title={title} />}
                {after}
            </p>
        </RowFrame>
    );
}

/**
 * Une notification : avatar de l'abonné ou du commentateur (médaillon anonyme
 * pour les votes et les likes), phrase, extrait, type et date. Toute la ligne
 * mène à sa cible ; sur la page, le nom de l'acteur mène aussi à son profil.
 * Les décisions de modération ont leur propre ligne, sans nom.
 */
export default function NotificationRow({
    notification: n,
    variant,
}: NotificationRowProps) {
    if (n.type === "REPORT_RESOLVED" || n.type === "CONTENT_HIDDEN") {
        return <ModerationRow notification={n} variant={variant} />;
    }
    return <ReaderRow notification={n} variant={variant} />;
}

/** Notification d'un lecteur : abonnement, commentaire, votes, likes. */
function ReaderRow({ notification: n, variant }: NotificationRowProps) {
    const panel = variant === "panel";
    const { icon: TypeIcon } = TYPE_META[n.type];
    const plural = n.actorCount > 1;
    const who = n.actor?.userName ?? readers(n.actorCount);

    const verb = {
        NEW_FOLLOWER: " vous suit désormais",
        REVIEW_COMMENT: " a commenté votre critique de ",
        REVIEW_HELPFUL: `${plural ? " ont" : " a"} trouvé votre critique de `,
        QUOTE_LIKED: `${plural ? " ont" : " a"} aimé votre citation de `,
    }[n.type as ReaderNotificationType];
    const tail = n.type === "REVIEW_HELPFUL" ? " utile" : "";

    return (
        <RowFrame
            n={n}
            panel={panel}
            ariaLabel={`${who}${verb}${n.book?.title ?? ""}${tail}`}
            medallion={
                <>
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
                </>
            }
        >
            <p className="text-foreground/85 font-body text-sm leading-snug">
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
                {n.book && <CitedTitle title={n.book.title} />}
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
        </RowFrame>
    );
}
