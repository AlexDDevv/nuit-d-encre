import { countOf } from "@/lib/format";
import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import Passage from "@/components/sections/shared/Passage";
import { Link } from "react-router-dom";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import FeedTargetLink from "./FeedTargetLink";
import FeedStreak from "./FeedStreak";
import LevelBadge from "@/components/sections/shared/LevelBadge";
import {
    CATEGORY_ICON,
    CATEGORY_LABEL,
    FEED_TYPE_TAG,
} from "@/components/sections/shared/activityCategory";
import {
    describeFeedEntry,
    formatRelativeDate,
    listShareOf,
    quoteOf,
    streakDaysOf,
} from "@/lib/profileActivity";
import { cn } from "@/lib/utils";
import { bookCountLabel } from "@/lib/bookList";
import { HiddenPassage } from "@/components/sections/shared/spoiler/SpoilerText";
import { FeedRowProps } from "@/types/types";

/**
 * Une entrée du fil : médaillon de l'acteur sur le filet, nom cliquable + niveau,
 * repère catégoriel, libellé d'action, chip de cible et horodatage relatif.
 */
export default function FeedRow({ entry, discovery }: FeedRowProps) {
    const { label } = describeFeedEntry(entry);
    // Famille classée par le back (même règle que le filtre du fil).
    const kind = entry.category;
    const tag = FEED_TYPE_TAG[entry.type];
    const Icon = tag?.icon ?? CATEGORY_ICON[kind];
    const tagLabel = tag?.label ?? CATEGORY_LABEL[kind];
    const streakDays = streakDaysOf(entry);
    const quote = quoteOf(entry);
    const listShare = listShareOf(entry);
    const created = new Date(entry.createdAt);

    return (
        <li className="fade-up relative flex items-start gap-4">
            {/* Posé sur le filet du fil, qu'il masque. */}
            <ReaderAvatar
                userName={entry.actor.userName}
                avatar={entry.actor.avatar}
                tone={discovery ? "deep" : "gold"}
                spin="hover"
                className="bg-background z-10 size-11 text-base"
            />
            <div className="min-w-0 flex-1 pb-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <TruncatedTooltip>
                        <Link
                            to={`/profil/${entry.actor.id}`}
                            className="text-foreground hover:text-primary focus-visible:ring-primary/70 font-body min-w-0 max-w-full truncate text-base font-bold underline-offset-4 transition-colors duration-200 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2"
                        >
                            {entry.actor.userName}
                        </Link>
                    </TruncatedTooltip>
                    <LevelBadge level={entry.actor.level} />
                </div>

                <div className="mt-1.5 flex items-start gap-2.5">
                    <span
                        aria-hidden="true"
                        className={cn(
                            "grid h-7 w-7 shrink-0 place-items-center rounded-md border",
                            tag?.reward
                                ? "border-reward-border bg-reward-subtle text-reward"
                                : "border-border bg-popover text-primary/80",
                        )}
                    >
                        <Icon size={15} />
                    </span>
                    <div className="min-w-0 pt-0.5">
                        <p className="text-foreground/85 font-body text-pretty text-base leading-snug">
                            {label}
                        </p>
                        {streakDays && <FeedStreak days={streakDays} />}
                        {quote && (
                            <Passage className="mt-2 line-clamp-4">
                                {quote.hasSpoiler ? (
                                    <HiddenPassage value={quote.text} />
                                ) : (
                                    quote.text
                                )}
                            </Passage>
                        )}
                        {listShare && (
                            <div className="mt-1.5">
                                <p className="text-muted-foreground tracking-label font-mono text-xs uppercase">
                                    {bookCountLabel(listShare.itemCount)}
                                </p>
                                <ul className="text-foreground/85 font-quote mt-1 flex flex-wrap gap-x-2 text-base italic">
                                    {listShare.titles.map((title, index) => (
                                        <li key={`${index}-${title}`}>
                                            {title}
                                            {index <
                                                listShare.titles.length - 1 && (
                                                <span
                                                    aria-hidden="true"
                                                    className="text-primary/50 not-italic"
                                                >
                                                    {" "}
                                                    ·
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                    {listShare.others > 0 && (
                                        <li className="text-muted-foreground">
                                            et{" "}
                                            {countOf(
                                                listShare.others,
                                                "autre",
                                                "autres",
                                            )}
                                        </li>
                                    )}
                                </ul>
                            </div>
                        )}
                        <FeedTargetLink entry={entry} />
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span
                                className={cn(
                                    "font-title text-xxs tracking-label font-bold uppercase",
                                    tag?.reward
                                        ? "text-reward"
                                        : "text-primary/65",
                                )}
                            >
                                {tagLabel}
                            </span>
                            <span
                                aria-hidden="true"
                                className="text-muted-foreground/40"
                            >
                                ·
                            </span>
                            <Tooltip
                                content={created.toLocaleString("fr-FR", {
                                    dateStyle: "long",
                                    timeStyle: "short",
                                })}
                            >
                                <time
                                    dateTime={created.toISOString()}
                                    className="text-muted-foreground font-body text-xs"
                                >
                                    {formatRelativeDate(entry.createdAt)}
                                </time>
                            </Tooltip>
                        </p>
                    </div>
                </div>
            </div>
        </li>
    );
}
