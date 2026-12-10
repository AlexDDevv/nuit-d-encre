import { DropdownMenu } from "radix-ui";
import {
    LuEllipsisVertical,
    LuPencil,
    LuShare2,
    LuTrash2,
} from "react-icons/lu";
import SpoilerText from "@/components/sections/shared/spoiler/SpoilerText";
import ReportButton from "@/components/sections/moderation/ReportButton";
import ModeratedNote from "@/components/sections/moderation/ModeratedNote";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { formatSessionDay } from "@/lib/readingSession";
import { cn } from "@/lib/utils";
import { ReadingSessionItemProps } from "@/types/types";

const MENU_ITEM =
    "font-body text-popover-foreground data-highlighted:bg-muted/60 data-highlighted:text-primary flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md px-3 text-sm font-medium outline-none";

/**
 * Séance du journal : losange sur le fil de la lecture (plein pour la plus
 * récente), jour, page atteinte, pages lues depuis la séance précédente, note
 * (spoilers floutés) et, pour le propriétaire, le menu Modifier / Supprimer.
 */
export default function ReadingSessionItem({
    session,
    delta,
    isLatest,
    onEdit,
    onDelete,
}: ReadingSessionItemProps) {
    const { user } = useAuthContext();
    const day = formatSessionDay(session.readOn);
    const editable = !!(onEdit || onDelete);
    // Le carnet modifiable est le sien ; celui d'un autre se lit seulement.
    const ownerId = editable ? user?.id : undefined;

    return (
        <li className="border-hairline group/session relative grid grid-cols-[22px_minmax(0,1fr)_auto] gap-x-3 border-b border-dashed py-3.5 last:border-b-0">
            {/* fil vertical de la lecture */}
            <span aria-hidden="true" className="relative flex justify-center">
                <span className="bg-primary/18 absolute -bottom-3.5 left-1/2 top-0 w-px group-first/session:top-2 group-last/session:bottom-auto group-last/session:h-2.5" />
                <span
                    className={cn(
                        "relative z-10 mt-1 size-2 rotate-45 border",
                        isLatest
                            ? "bg-primary border-primary"
                            : "bg-card border-primary/60",
                    )}
                />
            </span>

            <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <time
                        dateTime={session.readOn}
                        className="text-foreground font-body text-sm font-bold"
                    >
                        {day}
                    </time>
                    <span className="text-primary/90 font-mono text-sm font-medium">
                        p. {session.page}
                    </span>
                    {delta !== 0 && (
                        <span className="text-gold-muted font-mono text-xs">
                            {delta > 0 ? `+${delta}` : delta} p.
                        </span>
                    )}
                    {editable && session.isShared && session.note && (
                        <span className="border-primary/35 bg-primary/8 text-xxs tracking-label text-primary/80 inline-flex items-center gap-1 rounded-full border px-2 py-px font-mono uppercase">
                            <LuShare2 size={10} aria-hidden="true" />
                            Partagée
                        </span>
                    )}
                </div>
                {session.note && (
                    <p
                        className={cn(
                            "font-quote mt-2 whitespace-pre-wrap text-lg leading-[1.55]",
                            session.moderationReason
                                ? "text-foreground/60"
                                : "text-primary/92",
                        )}
                    >
                        <SpoilerText text={session.note} />
                    </p>
                )}
                {session.moderationReason && (
                    <ModeratedNote
                        targetType="READING_NOTE"
                        targetId={session.id}
                        reason={session.moderationReason}
                        ownerId={ownerId}
                        className="mt-2.5"
                    />
                )}
            </div>

            {editable ? (
                <DropdownMenu.Root>
                    <DropdownMenu.Trigger asChild>
                        <button
                            type="button"
                            aria-label={`Actions sur la séance du ${day}`}
                            className="text-muted-foreground hover:text-primary focus-visible:ring-ring -mr-2 -mt-2.5 grid size-11 cursor-pointer place-items-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2"
                        >
                            <LuEllipsisVertical size={18} aria-hidden="true" />
                        </button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                        <DropdownMenu.Content
                            align="end"
                            sideOffset={4}
                            className="border-border bg-popover shadow-lift z-80 flex min-w-44 flex-col rounded-lg border p-1.5"
                        >
                            {onEdit && (
                                <DropdownMenu.Item
                                    className={MENU_ITEM}
                                    onSelect={() => onEdit(session)}
                                >
                                    <LuPencil
                                        size={15}
                                        aria-hidden="true"
                                        className="text-muted-foreground"
                                    />
                                    Modifier
                                </DropdownMenu.Item>
                            )}
                            {onEdit && onDelete && (
                                <DropdownMenu.Separator className="border-hairline my-1 border-t border-dashed" />
                            )}
                            {onDelete && (
                                <DropdownMenu.Item
                                    className={cn(
                                        MENU_ITEM,
                                        "text-error data-highlighted:text-error",
                                    )}
                                    onSelect={() => onDelete(session)}
                                >
                                    <LuTrash2 size={15} aria-hidden="true" />
                                    Supprimer
                                </DropdownMenu.Item>
                            )}
                        </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                </DropdownMenu.Root>
            ) : session.note && !session.moderationReason ? (
                <ReportButton
                    target={{
                        targetType: "READING_NOTE",
                        targetId: session.id,
                        summary: `La note de carnet du ${day}`,
                    }}
                    ownerId={ownerId}
                    className="-mr-2 -mt-2.5"
                />
            ) : (
                <span />
            )}
        </li>
    );
}
