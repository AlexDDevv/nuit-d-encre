import { Link } from "react-router-dom";
import { LuLink, LuPencil, LuTrash2 } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import ListVisibilityBadge from "./ListVisibilityBadge";
import ReportButton from "@/components/sections/moderation/ReportButton";
import ModeratedNote from "@/components/sections/moderation/ModeratedNote";
import { useToast } from "@/hooks/toast/useToast";
import { bookCountLabel } from "@/lib/bookList";
import { BookListHeaderProps } from "@/types/types";

/** En-tête d'une liste : auteur, nom, description, actions. */
export default function BookListHeader({
    list,
    onEdit,
    onDelete,
    canDelete,
}: BookListHeaderProps) {
    const { showToast } = useToast();

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            showToast({ type: "success", title: "Lien copié" });
        } catch {
            showToast({
                type: "error",
                title: "Copie impossible",
                description: "Copiez l'adresse depuis la barre du navigateur.",
            });
        }
    };

    return (
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex max-w-3xl flex-col gap-4">
                {list.moderationReason && (
                    <ModeratedNote
                        targetType="BOOK_LIST"
                        targetId={list.id}
                        reason={list.moderationReason}
                        ownerId={list.owner.id}
                    />
                )}
                <Link
                    to={`/profil/${list.owner.id}`}
                    className="focus-visible:ring-ring group flex w-fit items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2"
                >
                    <ReaderAvatar
                        userName={list.owner.userName}
                        avatar={list.owner.avatar}
                        tone={list.isMine ? "gold" : "deep"}
                        className="size-9 text-sm md:size-10"
                    />
                    <span className="leading-tight">
                        <span className="font-quote text-gold-muted block text-sm italic">
                            Une liste de
                        </span>
                        <span className="text-foreground group-hover:text-primary font-body text-sm font-bold transition-colors">
                            {list.owner.userName}
                        </span>
                    </span>
                </Link>
                <h1 className="font-quote text-foreground text-balance text-4xl leading-tight md:text-5xl">
                    {list.name}
                </h1>
                {list.description && (
                    <p className="text-foreground/85 font-quote whitespace-pre-wrap text-base italic md:text-lg">
                        {list.description}
                    </p>
                )}
                <p className="flex flex-wrap items-center gap-3">
                    <span className="text-muted-foreground tracking-label font-mono text-xs uppercase">
                        {bookCountLabel(list.itemCount)}
                    </span>
                    <ListVisibilityBadge isPrivate={list.isPrivate} />
                </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                {!list.isPrivate && (
                    <Button
                        variant="outline"
                        size="md"
                        className="h-11"
                        leftIcon={<LuLink aria-hidden="true" />}
                        onClick={copyLink}
                    >
                        Copier le lien
                    </Button>
                )}
                {list.isMine && (
                    <Button
                        variant="secondary"
                        size="md"
                        className="h-11"
                        leftIcon={<LuPencil aria-hidden="true" />}
                        onClick={onEdit}
                    >
                        Modifier
                    </Button>
                )}
                {canDelete && (
                    <Button
                        variant="destructiveGhost"
                        size="md"
                        className="h-11"
                        leftIcon={<LuTrash2 aria-hidden="true" />}
                        onClick={onDelete}
                        ariaLabel="Supprimer la liste"
                    >
                        Supprimer
                    </Button>
                )}
                {!list.isMine && !list.isPrivate && !list.moderationReason && (
                    <ReportButton
                        variant="framed"
                        target={{
                            targetType: "BOOK_LIST",
                            targetId: list.id,
                            summary: `La liste « ${list.name} » de ${list.owner.userName}`,
                        }}
                        ownerId={list.owner.id}
                    />
                )}
            </div>
        </header>
    );
}
