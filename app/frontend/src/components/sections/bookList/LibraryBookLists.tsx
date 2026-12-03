import { useState } from "react";
import { LuGlobe, LuLock, LuPlus, LuScrollText } from "react-icons/lu";
import Banner from "@/components/UI/Banner/Banner";
import Button from "@/components/UI/Button/Button";
import EmptyStateCard from "@/components/UI/EmptyStateCard";
import FilterSegments from "@/components/UI/FilterSegments";
import NocturneLoader from "@/components/UI/loader/NocturneLoader";
import { Skeleton } from "@/components/UI/skeleton/Skeleton";
import LibraryControlBar from "@/components/sections/library/UI/LibraryControlBar";
import BookListCard from "./BookListCard";
import BookListFormDialog from "./BookListFormDialog";
import { BookListVisibilityFilter, matchesVisibility } from "@/lib/bookList";
import { LibraryBookListsProps } from "@/types/types";

/** Les deux usages d'une liste, présentés à qui n'en a pas encore. */
const USES = [
    {
        icon: LuLock,
        title: "Pour ranger",
        text: "« À offrir », « Lectures d'été », « Polars nordiques à lire » : des listes pour vous seul.",
    },
    {
        icon: LuGlobe,
        title: "Pour partager",
        text: "Une sélection ordonnée et commentée, sur votre profil et par lien.",
    },
];

const GRID =
    "stagger-in grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4";

/** Vue Listes de la bibliothèque : filtre de visibilité, création, cartes. */
export default function LibraryBookLists({
    lists,
    loading,
    error,
    onRetry,
}: LibraryBookListsProps) {
    const [filter, setFilter] = useState<BookListVisibilityFilter>("ALL");
    const [creating, setCreating] = useState(false);
    const publicCount = lists.filter((list) => !list.isPrivate).length;
    const shown = lists.filter((list) => matchesVisibility(list, filter));

    const newListButton = (label: string) => (
        <Button
            variant="primary"
            size="lg"
            className="h-11"
            leftIcon={<LuPlus aria-hidden="true" />}
            onClick={() => setCreating(true)}
        >
            {label}
        </Button>
    );

    let content;
    if (loading && lists.length === 0) {
        content = (
            <>
                <NocturneLoader
                    concept="livre"
                    dense
                    label="On feuillette les rayons…"
                />
                <div className={GRID} aria-hidden="true">
                    {Array.from({ length: 4 }, (_, i) => (
                        <div
                            key={i}
                            className="border-border bg-card/60 flex flex-col overflow-hidden rounded-xl border-2"
                        >
                            <Skeleton className="aspect-5/4 rounded-none" />
                            <div className="flex flex-col gap-2 p-3">
                                <Skeleton className="h-3.5 w-11/12" />
                                <Skeleton className="h-3.5 w-3/5" />
                                <Skeleton className="mt-1.5 h-2.5 w-2/5" />
                            </div>
                        </div>
                    ))}
                </div>
            </>
        );
    } else if (error) {
        content = (
            <Banner
                variant="error"
                title="La chandelle de l'atelier s'est éteinte"
                className="max-w-none"
                action={{
                    label: "Réessayer",
                    ariaLabel: "Recharger vos listes",
                    onClick: onRetry,
                }}
            >
                Vos listes n'ont pas pu être chargées. Vos livres, eux, sont
                toujours rangés.
            </Banner>
        );
    } else if (lists.length === 0) {
        content = (
            <EmptyStateCard
                align="center"
                iconSize="md"
                icon={
                    <LuScrollText
                        size={20}
                        className="text-primary"
                        aria-hidden="true"
                    />
                }
                title="Vos listes attendent leur premier nom"
                description={
                    <span className="flex flex-col items-center gap-4">
                        Une liste rassemble des livres sous le nom de votre
                        choix, qu'ils soient ou non dans vos rayons.
                        <span className="grid w-full max-w-xl gap-3 text-left sm:grid-cols-2">
                            {USES.map(({ icon: Icon, title, text }) => (
                                <span
                                    key={title}
                                    className="border-border bg-card rounded-lg border p-3.5"
                                >
                                    <span className="text-gold-muted tracking-caps flex items-center gap-1.5 font-mono text-xs uppercase">
                                        <Icon size={12} aria-hidden="true" />
                                        {title}
                                    </span>
                                    <span className="mt-1.5 block">{text}</span>
                                </span>
                            ))}
                        </span>
                        {newListButton("Créer ma première liste")}
                    </span>
                }
            />
        );
    } else {
        content = (
            <>
                <LibraryControlBar>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <FilterSegments<BookListVisibilityFilter>
                            ariaLabel="Filtrer vos listes"
                            value={filter}
                            onChange={setFilter}
                            segments={[
                                {
                                    value: "ALL",
                                    label: "Toutes",
                                    count: lists.length,
                                },
                                {
                                    value: "PUBLIC",
                                    label: "Publiques",
                                    count: publicCount,
                                },
                                {
                                    value: "PRIVATE",
                                    label: "Pour moi seul",
                                    count: lists.length - publicCount,
                                },
                            ]}
                        />
                        {newListButton("Nouvelle liste")}
                    </div>
                </LibraryControlBar>
                <div className={GRID}>
                    {shown.map((list) => (
                        <BookListCard key={list.id} list={list} />
                    ))}
                </div>
            </>
        );
    }

    return (
        <>
            {content}
            <BookListFormDialog
                isOpen={creating}
                onClose={() => setCreating(false)}
            />
        </>
    );
}
