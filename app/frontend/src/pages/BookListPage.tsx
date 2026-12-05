import PageTitle from "@/components/UI/PageTitle";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FaArrowLeftLong } from "react-icons/fa6";
import { LuFeather, LuLibrary } from "react-icons/lu";
import Banner from "@/components/UI/Banner/Banner";
import Button from "@/components/UI/Button/Button";
import EmptyStateCard from "@/components/UI/EmptyStateCard";
import BookListSkeleton from "@/components/UI/skeleton/BookListSkeleton";
import Ornament from "@/components/sections/shared/Ornament";
import BookListHeader from "@/components/sections/bookList/BookListHeader";
import BookListItemRow from "@/components/sections/bookList/BookListItemRow";
import BookListFormDialog from "@/components/sections/bookList/BookListFormDialog";
import BookListNoteDialog from "@/components/sections/bookList/BookListNoteDialog";
import { ConfirmDialog } from "@/components/UI/ConfirmDialog";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useToast } from "@/hooks/toast/useToast";
import { useBookList, useBookListItems } from "@/hooks/bookList/useBookLists";
import { useBookListMutations } from "@/hooks/bookList/useBookListMutations";
import { isNotFoundError } from "@/lib/graphqlErrors";
import {
    BOOK_LIST_MAX_ITEMS,
    LIBRARY_LISTS_PATH,
    moveItem,
} from "@/lib/bookList";
import { loginHref } from "@/lib/navigation";
import { parseGraphQLError } from "@/utils/graphql-error";
import { BookListItem } from "@/types/types";

/**
 * Page d'une liste : publique pour tous (visiteurs compris), privée pour son
 * seul propriétaire. Le propriétaire réordonne, commente, retire, modifie.
 */
export default function BookListPage() {
    const { slug = "" } = useParams<{ slug: string }>();
    const id = slug.slice(0, 36);
    const navigate = useNavigate();
    const { user } = useAuthContext();
    const { showToast } = useToast();
    const { list, loading, error, refetch } = useBookList(id);
    const owner = !!list?.isMine;
    // L'admin peut retirer la liste publique d'un autre (modération).
    const canDelete = owner || user?.role === "admin";
    const items = useBookListItems(list ? id : undefined, owner);
    const { reorder, removeItem, deleteList, isReordering, isDeleting } =
        useBookListMutations();

    const [editing, setEditing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [noteItem, setNoteItem] = useState<BookListItem | null>(null);
    const [removingId, setRemovingId] = useState<string | null>(null);
    const busy = isReordering || removingId !== null;

    if (error && isNotFoundError(error)) {
        throw new Response("Liste introuvable", { status: 404 });
    }

    const showError = (cause: unknown) => {
        const { title, description } = parseGraphQLError(cause, "saveBookList");
        showToast({ type: "error", title, description });
    };

    const move = async (index: number, delta: -1 | 1) => {
        const ids = items.items.map((item) => item.id);
        try {
            await reorder(id, moveItem(ids, index, delta));
        } catch (cause) {
            showError(cause);
            void items.refetch();
        }
    };

    const remove = async (itemId: string) => {
        setRemovingId(itemId);
        try {
            await removeItem(itemId);
        } catch (cause) {
            showError(cause);
        } finally {
            setRemovingId(null);
        }
    };

    const confirmDelete = async () => {
        try {
            await deleteList(id);
            showToast({ type: "success", title: "Liste supprimée" });
            navigate(owner ? LIBRARY_LISTS_PATH : `/profil/${list?.owner.id}`);
        } catch (cause) {
            const { title, description } = parseGraphQLError(
                cause,
                "deleteBookList",
            );
            showToast({ type: "error", title, description });
        }
    };

    const backLink = owner
        ? { to: LIBRARY_LISTS_PATH, label: "Vos listes" }
        : list
          ? {
                to: `/profil/${list.owner.id}`,
                label: `Profil de ${list.owner.userName}`,
            }
          : { to: "/books", label: "Le catalogue" };

    return (
        <section className="mx-auto flex w-full max-w-5xl flex-col gap-7">
            <PageTitle>{list?.name ?? "Liste de lecture"}</PageTitle>
            <Button
                variant="underlineText"
                size="sm"
                to={backLink.to}
                leftIcon={<FaArrowLeftLong />}
                className="w-fit"
            >
                {backLink.label}
            </Button>

            {loading && !list ? (
                <BookListSkeleton />
            ) : error || !list ? (
                <LoadErrorBanner
                    retryAriaLabel="Recharger la liste"
                    onRetry={() => void refetch()}
                >
                    Cette liste n'a pas pu être ouverte. Vérifiez votre
                    connexion, puis réessayez.
                </LoadErrorBanner>
            ) : (
                <>
                    <BookListHeader
                        list={list}
                        onEdit={() => setEditing(true)}
                        onDelete={() => setDeleting(true)}
                        canDelete={canDelete}
                    />
                    <Ornament className="self-center" width="w-24" />

                    {list.itemCount === 0 ? (
                        <EmptyStateCard
                            align="center"
                            iconSize="md"
                            icon={
                                <LuFeather
                                    size={20}
                                    className="text-primary"
                                    aria-hidden="true"
                                />
                            }
                            title="Cette liste attend ses premiers ouvrages"
                            description={
                                <span className="flex flex-col items-center gap-4">
                                    Depuis la fiche d'un livre, choisissez «
                                    Ajouter à une liste ».
                                    <Button
                                        variant="outline"
                                        size="lg"
                                        to="/books"
                                        leftIcon={
                                            <LuLibrary aria-hidden="true" />
                                        }
                                    >
                                        Parcourir le catalogue
                                    </Button>
                                </span>
                            }
                        />
                    ) : items.loading && items.items.length === 0 ? (
                        <BookListSkeleton />
                    ) : (
                        <ol className="stagger-in flex flex-col gap-4">
                            {items.items.map((item, index) => (
                                <BookListItemRow
                                    key={item.id}
                                    item={item}
                                    rank={index + 1}
                                    editable={owner}
                                    showStatus={!!user}
                                    isFirst={index === 0}
                                    isLast={index === items.items.length - 1}
                                    busy={busy}
                                    onMove={(delta) => void move(index, delta)}
                                    onEditNote={() => setNoteItem(item)}
                                    onRemove={() => void remove(item.id)}
                                />
                            ))}
                        </ol>
                    )}

                    {items.items.length > 0 &&
                        items.items.length < items.total && (
                            <div className="flex flex-col items-center gap-3">
                                <span className="text-muted-foreground tracking-label font-mono text-xs uppercase">
                                    {items.items.length} sur {items.total}
                                </span>
                                <Button
                                    variant="outline"
                                    onClick={items.loadMore}
                                    loading={items.loading}
                                >
                                    Voir plus
                                </Button>
                            </div>
                        )}

                    {owner && list.itemCount >= BOOK_LIST_MAX_ITEMS && (
                        <p className="text-muted-foreground font-body text-center text-sm">
                            Plafond atteint : {BOOK_LIST_MAX_ITEMS} livres par
                            liste. Retirez-en un pour en ajouter un autre.
                        </p>
                    )}

                    {!user && (
                        <Banner
                            variant="info"
                            title="Composez vos propres listes"
                            className="max-w-none"
                            action={{
                                label: "Se connecter",
                                ariaLabel: "Se connecter",
                                to: loginHref(`/listes/${slug}`),
                            }}
                        >
                            Connectez-vous pour voir où vous en êtes de ces
                            livres et les ranger à votre façon.
                        </Banner>
                    )}

                    {canDelete && (
                        <ConfirmDialog
                            open={deleting}
                            onCancel={() => setDeleting(false)}
                            onConfirm={confirmDelete}
                            loading={isDeleting}
                            title="Supprimer la liste ?"
                        >
                            « {list.name} » disparaît ; ses livres restent au
                            catalogue et dans les bibliothèques.
                        </ConfirmDialog>
                    )}
                    {owner && (
                        <>
                            <BookListFormDialog
                                isOpen={editing}
                                onClose={() => setEditing(false)}
                                list={list}
                            />

                            {noteItem && (
                                <BookListNoteDialog
                                    key={noteItem.id}
                                    isOpen
                                    onClose={() => setNoteItem(null)}
                                    item={noteItem}
                                />
                            )}
                        </>
                    )}
                </>
            )}
        </section>
    );
}
