import { formatNumber } from "@/lib/format";
import TruncatedCell from "@/components/sections/admin/ui/TruncatedCell";
import { useState } from "react";
import { useAdminUsers } from "@/hooks/admin/useAdminUsers";
import { useAdminMutations } from "@/hooks/admin/useAdminMutations";
import { ADMIN_PAGE_SIZE } from "@/hooks/admin/useAdminPage";
import { useDebounce } from "@/hooks/search/useDebounce";
import { useToast } from "@/hooks/toast/useToast";
import type { AdminUserRow } from "@/types/types";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import { RoleChip } from "@/components/sections/admin/ui/chips";
import { SearchInput } from "@/components/sections/admin/ui/SearchInput";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import Pagination from "@/components/UI/Pagination";
import {
    EmptyState,
    SkeletonRows,
} from "@/components/sections/admin/ui/feedback";
import { ConfirmDialog } from "@/components/UI/ConfirmDialog";
import {
    DataTable,
    type Column,
} from "@/components/sections/admin/ui/DataTable";

/** Onglet Utilisateurs : liste recherchable, paginée, avec suppression de compte. */
export function UsersTab() {
    const { deleteUser, isDeletingUser } = useAdminMutations();
    const { showToast } = useToast();

    const [query, setQuery] = useState("");
    const [pending, setPending] = useState<AdminUserRow | null>(null);

    const search = useDebounce(query.trim(), 300);
    const { rows, totalCount, page, setPage, loading, error, refetch } =
        useAdminUsers(search);

    const confirmDelete = async () => {
        if (!pending) return;
        try {
            await deleteUser(pending.id);
            showToast({
                type: "success",
                title: "Compte supprimé",
                description: `Le compte de ${pending.userName} a été supprimé.`,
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

    const columns: Column<AdminUserRow>[] = [
        {
            key: "user",
            header: "Utilisateur",
            primary: true,
            cell: (u) => (
                <div className="flex items-center gap-3">
                    <ReaderAvatar
                        userName={u.userName}
                        avatar={u.avatar}
                        tone="tinted"
                        spin="hover"
                        className="size-9.5 text-sm"
                    />
                    <TruncatedCell className="font-body text-foreground max-w-48 text-sm font-bold">
                        {u.userName}
                    </TruncatedCell>
                </div>
            ),
        },
        {
            key: "email",
            header: "Email",
            cell: (u) => (
                <TruncatedCell className="font-body text-muted-foreground max-w-64 text-sm">
                    {u.email}
                </TruncatedCell>
            ),
        },
        {
            key: "role",
            header: "Rôle",
            cell: (u) => <RoleChip role={u.role} />,
        },
        {
            key: "level",
            header: "Niveau",
            cell: (u) => (
                <span className="border-primary/35 bg-primary/10 font-title text-primary inline-grid h-7 w-7 place-items-center rounded-full border-2 text-sm font-black">
                    {u.level}
                </span>
            ),
        },
        {
            key: "xp",
            header: "XP",
            thClass: "text-right",
            tdClass: "text-right",
            cell: (u) => (
                <span className="font-title text-foreground/85 text-sm font-bold">
                    {formatNumber(u.xp)}
                </span>
            ),
        },
        {
            key: "inscrit",
            header: "Inscrit le",
            cell: (u) => (
                <span className="font-body text-muted-foreground whitespace-nowrap text-xs">
                    {new Date(u.createdAt).toLocaleDateString("fr-FR")}
                </span>
            ),
        },
    ];

    return (
        <section className="fade-up">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <SearchInput
                    value={query}
                    onChange={(v) => {
                        setQuery(v);
                        setPage(1);
                    }}
                    placeholder="Rechercher par nom ou email…"
                    className="min-w-80"
                />
            </div>

            {error ? (
                <LoadErrorBanner
                    title="Les comptes n'ont pas pu être chargés"
                    onRetry={() => void refetch()}
                    retryAriaLabel="Recharger les comptes"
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
                        message="Aucun utilisateur trouvé"
                        hint="Affinez votre recherche pour retrouver un lecteur."
                    />
                </div>
            ) : (
                <>
                    <DataTable
                        columns={columns}
                        rows={rows}
                        viewLabel="Voir le profil"
                        viewHref={(u) => `/profil/${u.id}`}
                        rowName={(u) => u.userName}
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
                loading={isDeletingUser}
                title="Supprimer ce compte ?"
                confirmLabel="Supprimer le compte"
                warning="Cette action est irréversible. Les critiques et contributions personnelles du lecteur seront supprimées."
            >
                {pending && (
                    <>
                        Le compte de{" "}
                        <span className="text-foreground font-bold">
                            {pending.userName}
                        </span>{" "}
                        sera définitivement supprimé de la bibliothèque.
                    </>
                )}
            </ConfirmDialog>
        </section>
    );
}
