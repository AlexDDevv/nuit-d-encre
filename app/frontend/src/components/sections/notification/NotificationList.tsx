import { Link } from "react-router-dom";
import { LuBell } from "react-icons/lu";
import EmptyStateCard from "@/components/UI/EmptyStateCard";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import { NotificationRowsSkeleton } from "@/components/UI/skeleton/NotificationsSkeleton";
import { timeBucket } from "@/lib/profileActivity";
import { NotificationListProps, ReaderNotification } from "@/types/types";
import NotificationRow from "./NotificationRow";

/** Notifications regroupées par période, dans l'ordre reçu (le plus récent d'abord). */
function byPeriod(items: ReaderNotification[]) {
    const groups: {
        key: string;
        label: string;
        items: ReaderNotification[];
    }[] = [];
    for (const item of items) {
        const bucket = timeBucket(item.occurredAt);
        const last = groups[groups.length - 1];
        if (last?.key === bucket.key) last.items.push(item);
        else groups.push({ ...bucket, items: [item] });
    }
    return groups;
}

/**
 * Liste des notifications et ses états (chargement, erreur, vide), partagée
 * par le panneau (liste continue) et la page (sections par période).
 */
export default function NotificationList({
    variant,
    items,
    loading,
    error,
    onRetry,
}: NotificationListProps) {
    const panel = variant === "panel";

    if (error && items.length === 0) {
        return (
            <div className={panel ? "p-4" : undefined}>
                <LoadErrorBanner
                    onRetry={onRetry}
                    retryAriaLabel="Réessayer de charger les notifications"
                >
                    Vos notifications n'ont pas pu être chargées.
                </LoadErrorBanner>
            </div>
        );
    }
    if (loading && items.length === 0) {
        return (
            <div className={panel ? "p-4" : undefined}>
                <NotificationRowsSkeleton rows={panel ? 3 : 4} />
            </div>
        );
    }
    if (items.length === 0) {
        return (
            <div className={panel ? "p-4" : "flex flex-col items-center gap-4"}>
                <EmptyStateCard
                    align="center"
                    icon={
                        <LuBell aria-hidden="true" className="text-primary" />
                    }
                    title="Rien de neuf pour l'instant"
                    description="Quand un lecteur vous suivra, commentera une critique, la jugera utile ou aimera une de vos citations, vous le verrez ici."
                />
                {!panel && (
                    <Link
                        to="/books"
                        className="text-primary font-body focus-visible:ring-ring text-sm font-bold underline-offset-4 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2"
                    >
                        Rédiger une critique
                    </Link>
                )}
            </div>
        );
    }

    if (panel) {
        return (
            <ul>
                {items.map((item) => (
                    <li key={item.id}>
                        <NotificationRow notification={item} variant="panel" />
                    </li>
                ))}
            </ul>
        );
    }

    return (
        <div className="flex flex-col gap-8">
            {byPeriod(items).map((group) => (
                <section
                    key={group.key}
                    aria-labelledby={`periode-${group.key}`}
                >
                    <div className="mb-3 flex items-center gap-3">
                        <span
                            aria-hidden="true"
                            className="text-primary/70 text-xxxs"
                        >
                            ◆
                        </span>
                        <h2
                            id={`periode-${group.key}`}
                            className="text-muted-foreground font-title tracking-spaced text-xs font-bold uppercase"
                        >
                            {group.label}
                        </h2>
                        <span
                            aria-hidden="true"
                            className="from-border bg-linear-to-r h-px flex-1 to-transparent"
                        />
                    </div>
                    <ul className="flex flex-col gap-2.5">
                        {group.items.map((item) => (
                            <li key={item.id}>
                                <NotificationRow
                                    notification={item}
                                    variant="page"
                                />
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
}
