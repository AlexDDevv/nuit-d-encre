import { useState } from "react";
import { LuUserX } from "react-icons/lu";
import FilterSegments from "@/components/UI/FilterSegments";
import Pagination from "@/components/UI/Pagination";
import Pill from "@/components/UI/Pill";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import {
    DataTable,
    type Column,
} from "@/components/sections/admin/ui/DataTable";
import TruncatedCell from "@/components/sections/admin/ui/TruncatedCell";
import {
    EmptyState,
    SkeletonRows,
} from "@/components/sections/admin/ui/feedback";
import {
    MODERATION_PAGE_SIZE,
    useModerationDecisions,
    useModerationQueue,
    useModerationSummary,
} from "@/hooks/moderation/useModeration";
import { useToast } from "@/hooks/toast/useToast";
import { formatRelativeDate } from "@/lib/profileActivity";
import {
    REPORT_REASON_LABELS,
    TARGET_TYPE_LABELS,
    queueItemName,
    reasonInSentence,
} from "@/lib/report";
import {
    ModerationQueueItem,
    ModerationSection,
    PendingDecision,
} from "@/types/types";
import ModerationConfirm from "./ModerationConfirm";
import ModerationDetail from "./ModerationDetail";
import ModerationRowActions from "./ModerationRowActions";
import { moderationStatusLabel } from "./moderationStatus";

const EMPTY: Record<ModerationSection, { message: string; hint: string }> = {
    OPEN: {
        message: "Rien à traiter",
        hint: "Aucun signalement n'attend. Les nouveaux arriveront ici.",
    },
    HIDDEN: {
        message: "Aucun contenu masqué",
        hint: "Les contenus masqués par l'équipe apparaîtront ici.",
    },
    CLOSED: {
        message: "Aucun signalement classé",
        hint: "Les signalements classés ou corrigés apparaîtront ici.",
    },
};

/** Extrait d'une ligne : le texte, la fiche, ou l'absence du contenu. */
function excerpt(item: ModerationQueueItem): string {
    if (item.isDeleted) return "Contenu supprimé depuis";
    if (item.targetType === "PROFILE") {
        return item.content ? `Bio : « ${item.content} »` : "Profil sans bio";
    }
    if (item.targetType === "BOOK" || item.targetType === "AUTHOR") {
        return item.content ?? "";
    }
    return item.content ? `« ${item.content} »` : "";
}

/** Date et nature de la dernière étape : signalement, masquage, décision. */
function lastStep(item: ModerationQueueItem): string {
    if (item.status === "OPEN") return formatRelativeDate(item.lastReportedAt);
    if (item.moderatedAt && item.moderationReason) {
        return `${reasonInSentence(item.moderationReason)} · ${formatRelativeDate(item.moderatedAt)}`;
    }
    return `${moderationStatusLabel(item)} · ${formatRelativeDate(item.resolvedAt ?? item.lastReportedAt)}`;
}

const COLUMNS: Column<ModerationQueueItem>[] = [
    {
        key: "type",
        header: "Contenu",
        primary: true,
        cell: (item) => (
            <Pill tone="muted">{TARGET_TYPE_LABELS[item.targetType]}</Pill>
        ),
    },
    {
        key: "excerpt",
        header: "Extrait",
        cell: (item) => (
            <span className="flex flex-col">
                <TruncatedCell className="font-quote max-w-72 italic">
                    {excerpt(item)}
                </TruncatedCell>
                {item.book && item.targetType !== "BOOK" && (
                    <span className="text-muted-foreground text-xs">
                        sur {item.book.title}
                    </span>
                )}
            </span>
        ),
    },
    {
        key: "owner",
        header: "Auteur",
        cell: (item) =>
            item.owner ? (
                <span className="inline-flex items-center gap-2">
                    <ReaderAvatar
                        userName={item.owner.userName}
                        avatar={item.owner.avatar}
                        tone="tinted"
                        className="size-7 text-xs"
                    />
                    {item.owner.userName}
                </span>
            ) : (
                <span className="text-muted-foreground inline-flex items-center gap-2">
                    <LuUserX aria-hidden="true" /> Compte supprimé
                </span>
            ),
    },
    {
        key: "reports",
        header: "Signalements",
        cell: (item) => (
            <span className="flex flex-col">
                <span className="font-mono">{item.reportCount}</span>
                {item.reasons[0] && (
                    <span className="text-muted-foreground text-xs">
                        {REPORT_REASON_LABELS[item.reasons[0].reason]}
                        {item.reasons.length > 1 &&
                            ` + ${item.reasons.length - 1} autre${item.reasons.length > 2 ? "s" : ""} motif${item.reasons.length > 2 ? "s" : ""}`}
                    </span>
                )}
            </span>
        ),
    },
    {
        key: "when",
        header: "Dernier",
        cell: (item) => (
            <span className="text-muted-foreground text-xs">
                {lastStep(item)}
            </span>
        ),
    },
];

/**
 * Onglet « Signalements » : une ligne par contenu signalé, en trois
 * sections. Toute décision se confirme, et ferme d'un coup les signalements
 * ouverts du contenu.
 */
export function ModerationTab() {
    const [section, setSection] = useState<ModerationSection>("OPEN");
    const [page, setPage] = useState(1);
    const [open, setOpen] = useState<ModerationQueueItem | null>(null);
    const [pending, setPending] = useState<PendingDecision | null>(null);
    const { summary } = useModerationSummary();
    const { items, totalCount, loading, error, refetch } = useModerationQueue(
        section,
        page,
    );
    const { moderate, unhide, busy } = useModerationDecisions();
    const { showToast } = useToast();

    const changeSection = (next: ModerationSection) => {
        setSection(next);
        setPage(1);
    };

    const confirm = async () => {
        if (!pending) return;
        const { item, kind, reason, resetUserName } = pending;
        const target = { targetType: item.targetType, targetId: item.targetId };
        try {
            if (kind === "UNHIDE") {
                await unhide(target);
            } else {
                await moderate({
                    ...target,
                    action: kind,
                    ...(kind === "HIDE" ? { reason } : {}),
                    ...(resetUserName ? { resetUserName: true } : {}),
                });
            }
            showToast({
                type: "success",
                title: {
                    HIDE: "Contenu masqué",
                    DISMISS: "Signalement classé",
                    RESOLVE: "Fiche marquée corrigée",
                    UNHIDE: "Masquage levé",
                }[kind],
            });
            setOpen(null);
        } catch {
            showToast({
                type: "error",
                title: "Décision impossible",
                description:
                    "Le contenu a changé entre-temps. Rechargez la file.",
            });
        } finally {
            setPending(null);
        }
    };

    return (
        <section className="fade-up flex flex-col gap-5">
            <FilterSegments
                ariaLabel="Sections de la file de modération"
                value={section}
                onChange={changeSection}
                segments={[
                    {
                        value: "OPEN",
                        label: "À traiter",
                        count: summary?.open ?? 0,
                    },
                    {
                        value: "HIDDEN",
                        label: "Masqués",
                        count: summary?.hidden ?? 0,
                    },
                    {
                        value: "CLOSED",
                        label: "Classés",
                        count: summary?.closed ?? 0,
                    },
                ]}
            />

            {error ? (
                <LoadErrorBanner
                    title="La file n'a pas pu être chargée"
                    onRetry={() => void refetch()}
                    retryAriaLabel="Recharger la file de modération"
                >
                    La chandelle de l'atelier s'est éteinte en chemin.
                </LoadErrorBanner>
            ) : loading ? (
                <div className="border-border bg-card rounded-xl border-2">
                    <SkeletonRows rows={6} cols={6} />
                </div>
            ) : items.length === 0 ? (
                <div className="border-border bg-card rounded-xl border-2">
                    <EmptyState {...EMPTY[section]} />
                </div>
            ) : (
                <>
                    <DataTable
                        columns={COLUMNS}
                        rows={items}
                        rowName={queueItemName}
                        actions={(item) => (
                            <ModerationRowActions
                                item={item}
                                onOpen={setOpen}
                                onDecide={setPending}
                            />
                        )}
                    />
                    <Pagination
                        currentPage={page}
                        totalCount={totalCount}
                        perPage={MODERATION_PAGE_SIZE}
                        onPageChange={setPage}
                        className="my-2"
                    />
                </>
            )}

            <ModerationDetail
                item={open}
                onClose={() => setOpen(null)}
                onDecide={setPending}
            />
            <ModerationConfirm
                pending={pending}
                busy={busy}
                onCancel={() => setPending(null)}
                onConfirm={confirm}
            />
        </section>
    );
}
