import { countOf } from "@/lib/format";
import Button from "@/components/UI/Button";
import PageTitle from "@/components/UI/PageTitle";
import NotificationList from "@/components/sections/notification/NotificationList";
import NotificationsHeader from "@/components/sections/notification/NotificationsHeader";
import { useNotifications } from "@/hooks/notification/useNotifications";

const PAGE = 20;

/** Page Notifications : tout ce qui concerne le lecteur, par période. */
export default function Notifications() {
    const { items, loading, error, refetch, loadMore, hasMore } =
        useNotifications(PAGE);
    const fresh = items.filter((item) => item.isNew).length;

    return (
        <section className="max-w-180 mx-auto flex w-full flex-col gap-8 px-3.5 pb-14 pt-5 sm:px-6 sm:pt-12">
            <PageTitle>Notifications</PageTitle>
            <NotificationsHeader />
            {fresh > 0 && (
                <p className="text-foreground/85 font-body -mt-4 flex items-center gap-2 text-sm">
                    <span
                        aria-hidden="true"
                        className="bg-primary size-2 rounded-full"
                    />
                    {countOf(fresh, "nouvelle", "nouvelles")} depuis votre
                    dernière visite
                </p>
            )}
            <NotificationList
                variant="page"
                items={items}
                loading={loading}
                error={error}
                onRetry={() => void refetch()}
            />
            {hasMore && (
                <Button
                    variant="outline"
                    className="self-center"
                    loading={loading}
                    onClick={() => void loadMore()}
                >
                    Voir plus
                </Button>
            )}
        </section>
    );
}
