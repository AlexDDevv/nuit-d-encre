import { useState } from "react";
import { useLocation } from "react-router-dom";
import { LuLock, LuLogIn, LuPlus } from "react-icons/lu";
import SheetDialog from "@/components/UI/SheetDialog";
import Button from "@/components/UI/Button/Button";
import { Checkbox } from "@/components/UI/Checkbox";
import { Input } from "@/components/UI/form/Input";
import BookCover from "@/components/sections/book/BookCover";
import MoonMedallion from "@/components/sections/shared/MoonMedallion";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useToast } from "@/hooks/toast/useToast";
import { useMyBookLists } from "@/hooks/bookList/useBookLists";
import { useBookListMutations } from "@/hooks/bookList/useBookListMutations";
import { BOOK_LIST_NAME_MAX, bookCountLabel } from "@/lib/bookList";
import { loginHref, registerHref } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { parseGraphQLError } from "@/utils/graphql-error";
import { AddToListDialogProps } from "@/types/types";

/**
 * Ranger un livre dans ses listes : cases à cocher, création d'une liste à la
 * volée (aussitôt cochée), enregistrement en un seul appel. Un visiteur est
 * invité à se connecter.
 */
export default function AddToListDialog({
    isOpen,
    onClose,
    book,
}: AddToListDialogProps) {
    const { user } = useAuthContext();
    const { pathname } = useLocation();
    const { showToast } = useToast();
    const { lists, loading } = useMyBookLists(book.id, !isOpen || !user);
    const { createList, setBookInLists, isCreating, isSavingInLists } =
        useBookListMutations();
    const busy = isCreating || isSavingInLists;

    const initial = lists
        .filter((list) => list.containsBook)
        .map((list) => list.id);
    // Null tant que le lecteur n'a rien touché : la sélection suit le serveur.
    const [picked, setPicked] = useState<string[] | null>(null);
    const selected = picked ?? initial;
    const [newName, setNewName] = useState("");

    const changed =
        selected.length !== initial.length ||
        selected.some((id) => !initial.includes(id));

    const toggle = (id: string) =>
        setPicked(
            selected.includes(id)
                ? selected.filter((other) => other !== id)
                : [...selected, id],
        );

    const create = async () => {
        const name = newName.trim();
        if (!name) return;
        try {
            const created = await createList({ name, isPrivate: true });
            if (created) setPicked([...selected, created.id]);
            setNewName("");
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "saveBookList",
            );
            showToast({ type: "error", title, description });
        }
    };

    const save = async () => {
        try {
            const result = await setBookInLists(book.id, selected);
            const xp = result?.xpGained ?? 0;
            showToast(
                xp > 0
                    ? {
                          type: "reward",
                          title: `+${xp} XP`,
                          description: "Votre première liste partagée.",
                      }
                    : { type: "success", title: "Vos listes sont à jour" },
            );
            onClose();
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "saveBookInLists",
            );
            showToast({ type: "error", title, description });
        }
    };

    const header = (
        <div className="flex items-center gap-3">
            <BookCover
                coverUrl={book.coverUrl}
                title={book.title}
                author={book.author}
                compact
                className="aspect-2/3 bg-background w-11 shrink-0 rounded-sm"
            />
            <div className="min-w-0">
                <p className="text-xxs tracking-caps text-gold-muted font-mono uppercase">
                    Ajouter à une liste
                </p>
                <p className="font-quote text-foreground truncate text-lg italic">
                    {book.title}
                </p>
                <p className="text-muted-foreground font-body truncate text-xs">
                    {book.author}
                </p>
            </div>
        </div>
    );

    if (!user) {
        return (
            <SheetDialog
                isOpen={isOpen}
                onClose={onClose}
                ariaLabel="Se connecter pour ajouter à une liste"
                header={header}
            >
                <div className="flex flex-col items-center gap-3 py-4 text-center">
                    <MoonMedallion size={56} ring />
                    <h3 className="font-quote text-foreground text-xl">
                        Rangez ce livre dans vos listes
                    </h3>
                    <p className="text-muted-foreground font-body text-sm">
                        Connectez-vous pour composer vos listes, pour vous seul
                        ou à partager.
                    </p>
                    <Button
                        to={loginHref(pathname)}
                        variant="primary"
                        size="lg"
                        leftIcon={<LuLogIn aria-hidden="true" />}
                        ariaLabel="Se connecter"
                        className="mt-2 h-11"
                    >
                        Se connecter
                    </Button>
                    <Button
                        to={registerHref(pathname)}
                        variant="text"
                        size="md"
                        ariaLabel="Créer un compte"
                    >
                        Créer un compte
                    </Button>
                </div>
            </SheetDialog>
        );
    }

    const isEmpty = !loading && lists.length === 0;

    return (
        <SheetDialog
            isOpen={isOpen}
            onClose={onClose}
            busy={busy}
            ariaLabel="Ajouter à une liste"
            header={header}
            footer={
                <>
                    <Button
                        variant="text"
                        size="md"
                        onClick={onClose}
                        disabled={busy}
                    >
                        Annuler
                    </Button>
                    <Button
                        variant="primary"
                        size="lg"
                        className="h-11 flex-1 md:flex-none"
                        loading={isSavingInLists}
                        disabled={busy || !changed}
                        onClick={save}
                    >
                        Enregistrer
                    </Button>
                </>
            }
        >
            {isEmpty ? (
                <div>
                    <p className="font-quote text-foreground text-lg italic">
                        Vous n'avez encore aucune liste.
                    </p>
                    <p className="text-muted-foreground font-body mt-1.5 text-sm">
                        Donnez-lui un nom : ce livre y entrera aussitôt.
                    </p>
                </div>
            ) : (
                <ul className="flex flex-col gap-1">
                    {lists.map((list) => {
                        const checked = selected.includes(list.id);
                        return (
                            <li key={list.id}>
                                <label
                                    className={cn(
                                        "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 transition-colors",
                                        checked
                                            ? "border-primary/40 bg-secondary/30"
                                            : "hover:bg-muted/40 border-transparent",
                                    )}
                                >
                                    <Checkbox
                                        id={`book-list-${list.id}`}
                                        checked={checked}
                                        disabled={busy}
                                        onCheckedChange={() => toggle(list.id)}
                                    />
                                    <span className="text-foreground font-body min-w-0 flex-1 truncate text-sm">
                                        {list.name}
                                    </span>
                                    {list.isPrivate && (
                                        <span title="Pour moi seul">
                                            <LuLock
                                                size={12}
                                                className="text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                            <span className="sr-only">
                                                Pour moi seul
                                            </span>
                                        </span>
                                    )}
                                    <span className="text-muted-foreground font-mono text-xs">
                                        {bookCountLabel(list.itemCount)}
                                    </span>
                                </label>
                            </li>
                        );
                    })}
                </ul>
            )}

            <div className="flex flex-col gap-1.5">
                <label
                    htmlFor="new-book-list"
                    className="text-primary/65 text-xxs tracking-caps font-mono font-medium uppercase"
                >
                    Nouvelle liste
                </label>
                <div className="flex items-center gap-2">
                    <Input
                        id="new-book-list"
                        value={newName}
                        maxLength={BOOK_LIST_NAME_MAX}
                        placeholder="Nom de la liste"
                        disabled={busy}
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                void create();
                            }
                        }}
                    />
                    <Button
                        variant="outline"
                        size="md"
                        className="h-11 shrink-0"
                        leftIcon={<LuPlus aria-hidden="true" />}
                        loading={isCreating}
                        disabled={busy || !newName.trim()}
                        onClick={create}
                    >
                        Créer
                    </Button>
                </div>
                <span className="text-muted-foreground font-body text-xs">
                    {isEmpty
                        ? "Elle sera « Pour moi seul ». Vous pourrez la partager ensuite."
                        : "Elle sera « Pour moi seul » et aussitôt cochée."}
                </span>
            </div>
        </SheetDialog>
    );
}
