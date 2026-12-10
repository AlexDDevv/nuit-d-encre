import TruncatedCell from "@/components/sections/admin/ui/TruncatedCell";
import { useState } from "react";
import { LuBookOpen, LuFeather, LuGlobe } from "react-icons/lu";
import { useAdminAuthors } from "@/hooks/admin/useAdminAuthors";
import { useAdminMutations } from "@/hooks/admin/useAdminMutations";
import { usePagination } from "@/hooks/admin/usePagination";
import { useToast } from "@/hooks/toast/useToast";
import { authorPath, authorFullName } from "@/lib/utils";
import type { AdminAuthorRow } from "@/types/types";
import { SearchInput } from "@/components/sections/admin/ui/SearchInput";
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

/** Onglet Auteurs : recherche par nom, suppression (refusée si livres associés). */
export function AuthorsTab() {
    const { authors, isLoadingAuthors } = useAdminAuthors();
    const { deleteAuthor, isDeletingAuthor } = useAdminMutations();
    const { showToast } = useToast();

    const [query, setQuery] = useState("");
    const [pending, setPending] = useState<AdminAuthorRow | null>(null);

    const term = query.toLowerCase();
    const filtered = authors.filter(
        (a) =>
            a.firstname.toLowerCase().includes(term) ||
            a.lastname.toLowerCase().includes(term),
    );
    const { page, setPage, slice, perPage } = usePagination(filtered, 20);

    const confirmDelete = async () => {
        if (!pending) return;
        try {
            await deleteAuthor(pending.id);
            showToast({
                type: "success",
                title: "Auteur supprimé",
                description: `${authorFullName(pending)} a été retiré.`,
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

    const columns: Column<AdminAuthorRow>[] = [
        {
            key: "auteur",
            header: "Auteur",
            primary: true,
            cell: (a) => (
                <div className="flex items-center gap-3">
                    <span className="border-border bg-popover text-primary/70 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2">
                        <LuFeather size={16} />
                    </span>
                    <TruncatedCell className="font-quote text-foreground max-w-64 text-base">
                        {a.firstname}{" "}
                        <span className="font-medium">{a.lastname}</span>
                    </TruncatedCell>
                </div>
            ),
        },
        {
            key: "prenom",
            header: "Prénom",
            hideOnMobile: true,
            cell: (a) => (
                <TruncatedCell className="font-body text-foreground/85 max-w-40 text-sm">
                    {a.firstname}
                </TruncatedCell>
            ),
        },
        {
            key: "nom",
            header: "Nom",
            hideOnMobile: true,
            cell: (a) => (
                <TruncatedCell className="font-body text-foreground/90 max-w-48 text-sm font-bold">
                    {a.lastname}
                </TruncatedCell>
            ),
        },
        {
            key: "nat",
            header: "Nationalité",
            cell: (a) => (
                <span className="font-body text-muted-foreground inline-flex items-center gap-1.5 text-sm">
                    <LuGlobe size={13} className="text-primary/55" />
                    {a.nationality || "-"}
                </span>
            ),
        },
        {
            key: "nb",
            header: "Livres",
            cell: (a) => (
                <span className="border-secondary/60 bg-secondary/35 font-title text-secondary-foreground inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold">
                    <LuBookOpen size={12} /> {a.bookCount}
                </span>
            ),
        },
        {
            key: "par",
            header: "Ajouté par",
            cell: (a) => (
                <TruncatedCell className="font-body text-muted-foreground max-w-40 text-xs">
                    {a.user?.userName ?? "-"}
                </TruncatedCell>
            ),
        },
        {
            key: "le",
            header: "Ajouté le",
            cell: (a) => (
                <span className="font-body text-muted-foreground whitespace-nowrap text-xs">
                    {new Date(a.createdAt).toLocaleDateString("fr-FR")}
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
                    placeholder="Rechercher par prénom ou nom…"
                    className="min-w-80"
                />
            </div>

            {isLoadingAuthors ? (
                <div className="border-border bg-card rounded-xl border-2">
                    <SkeletonRows rows={8} cols={6} />
                </div>
            ) : filtered.length === 0 ? (
                <div className="border-border bg-card rounded-xl border-2">
                    <EmptyState
                        message="Aucun auteur trouvé"
                        hint="Essayez un autre prénom ou nom de famille."
                    />
                </div>
            ) : (
                <>
                    <DataTable
                        columns={columns}
                        rows={slice}
                        viewLabel="Voir l'auteur"
                        viewHref={(a) => authorPath(a)}
                        rowName={(a) => authorFullName(a)}
                        onDelete={setPending}
                    />
                    <Pagination
                        currentPage={page}
                        totalCount={filtered.length}
                        perPage={perPage}
                        onPageChange={setPage}
                        className="my-6"
                    />
                </>
            )}

            <ConfirmDialog
                open={!!pending}
                onCancel={() => setPending(null)}
                onConfirm={confirmDelete}
                loading={isDeletingAuthor}
                title="Supprimer cet auteur ?"
                confirmLabel="Supprimer l'auteur"
                warning={
                    pending && pending.bookCount > 0
                        ? `${pending.bookCount} livre(s) sont associés à cet auteur ; détachez-les d'abord, la suppression sera refusée tant qu'ils existent.`
                        : undefined
                }
            >
                {pending && (
                    <>
                        L'auteur{" "}
                        <span className="font-quote text-foreground">
                            {pending.firstname} {pending.lastname}
                        </span>{" "}
                        sera retiré de la bibliothèque.
                    </>
                )}
            </ConfirmDialog>
        </section>
    );
}
