import { useState } from "react";
import { useAdminReviews } from "@/hooks/admin/useAdminReviews";
import { useAdminMutations } from "@/hooks/admin/useAdminMutations";
import { ADMIN_PAGE_SIZE } from "@/hooks/admin/useAdminPage";
import { useToast } from "@/hooks/toast/useToast";
import type { AdminReviewRow } from "@/types/types";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import Pagination from "@/components/UI/Pagination";
import {
    EmptyState,
    SkeletonRows,
} from "@/components/sections/admin/ui/feedback";
import { ConfirmDialog } from "@/components/UI/ConfirmDialog";
import ReviewsTable from "../reviews/ReviewsTable";

/** Onglet Critiques : liste triée par date, dépliage inline et suppression. */
export function ReviewsTab() {
    const { rows, totalCount, page, setPage, loading, error, refetch } =
        useAdminReviews();
    const { deleteReview, isDeletingReview } = useAdminMutations();
    const { showToast } = useToast();

    const [expanded, setExpanded] = useState<string | null>(null);
    const [pending, setPending] = useState<AdminReviewRow | null>(null);

    const confirmDelete = async () => {
        if (!pending) return;
        try {
            await deleteReview(pending.id);
            showToast({
                type: "success",
                title: "Critique supprimée",
                description: `La critique de ${pending.user?.userName ?? "Lecteur supprimé"} a été supprimée.`,
            });
        } catch (error) {
            showToast({
                type: "error",
                title: "Suppression impossible",
                description: (error as Error).message,
            });
        } finally {
            setPending(null);
        }
    };

    return (
        <section className="fade-up">
            {error ? (
                <LoadErrorBanner
                    title="Les critiques n'ont pas pu être chargées"
                    onRetry={() => void refetch()}
                    retryAriaLabel="Recharger les critiques"
                >
                    La chandelle de l'atelier s'est éteinte en chemin.
                </LoadErrorBanner>
            ) : loading ? (
                <div className="border-border bg-card rounded-xl border-2">
                    <SkeletonRows rows={8} cols={6} />
                </div>
            ) : rows.length === 0 ? (
                <div className="border-border bg-card rounded-xl border-2">
                    <EmptyState
                        message="Aucune critique"
                        hint="Les critiques publiées apparaîtront ici."
                    />
                </div>
            ) : (
                <>
                    <ReviewsTable
                        reviews={rows}
                        expanded={expanded}
                        setExpanded={setExpanded}
                        onDelete={setPending}
                    />
                    <Pagination
                        currentPage={page}
                        totalCount={totalCount}
                        perPage={ADMIN_PAGE_SIZE}
                        onPageChange={setPage}
                        className="my-6"
                    />
                </>
            )}

            <ConfirmDialog
                open={!!pending}
                onCancel={() => setPending(null)}
                onConfirm={confirmDelete}
                loading={isDeletingReview}
                title="Supprimer cette critique ?"
                confirmLabel="Supprimer la critique"
            >
                {pending && (
                    <>
                        La critique de{" "}
                        <span className="text-foreground font-bold">
                            {pending.user?.userName ?? "Lecteur supprimé"}
                        </span>{" "}
                        sur «{" "}
                        <span className="font-quote text-foreground">
                            {pending.book.title}
                        </span>{" "}
                        » sera supprimée.
                    </>
                )}
            </ConfirmDialog>
        </section>
    );
}
