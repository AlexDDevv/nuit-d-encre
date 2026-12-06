import { LuList } from "react-icons/lu";
import SectionSkeleton from "@/components/UI/skeleton/SectionSkeleton";
import Button from "@/components/UI/Button/Button";
import BookListLinkRow from "@/components/sections/bookList/BookListLinkRow";
import { useUserBookLists } from "@/hooks/bookList/useBookLists";
import { LIBRARY_LISTS_PATH } from "@/lib/bookList";
import { ProfileBookListsProps } from "@/types/types";
import { Card, SectionHeading } from "./ProfileUI";

const PAGE_SIZE = 5;

/**
 * Listes d'un lecteur : ses listes publiques pour un visiteur, toutes (avec
 * leur visibilité) pour lui-même, qui les gère depuis sa bibliothèque.
 */
export default function ProfileBookLists({
    userId,
    userName,
    isOwnProfile,
}: ProfileBookListsProps) {
    const { lists, total, loading, hasMore, loadMore } = useUserBookLists(
        userId,
        PAGE_SIZE,
    );

    return (
        <section className="fade-up">
            <SectionHeading
                icon={LuList}
                right={
                    isOwnProfile &&
                    total > 0 && (
                        <Button
                            variant="underlineText"
                            size="sm"
                            to={LIBRARY_LISTS_PATH}
                        >
                            Toutes vos listes
                        </Button>
                    )
                }
            >
                {total > 0 ? `Listes (${total})` : "Listes"}
            </SectionHeading>
            {loading && lists.length === 0 ? (
                <SectionSkeleton label="Chargement des listes" />
            ) : lists.length === 0 ? (
                <Card glow={false} className="p-5 md:p-6">
                    <p className="text-muted-foreground/75 font-quote py-6 text-center text-base italic">
                        {isOwnProfile
                            ? "Aucune liste pour l'instant."
                            : `${userName} n'a encore partagé aucune liste : ses sélections publiques apparaîtront ici.`}
                    </p>
                    {isOwnProfile && (
                        <div className="flex justify-center">
                            <Button
                                variant="underlineText"
                                size="sm"
                                to={LIBRARY_LISTS_PATH}
                            >
                                Créer une liste
                            </Button>
                        </div>
                    )}
                </Card>
            ) : (
                <div className="flex flex-col gap-4">
                    <Card
                        glow={false}
                        className="divide-border divide-y overflow-hidden"
                    >
                        {lists.map((list) => (
                            <BookListLinkRow
                                key={list.id}
                                list={list}
                                showVisibility={isOwnProfile}
                            />
                        ))}
                    </Card>
                    {hasMore && (
                        <Button
                            variant="secondary"
                            className="self-center"
                            onClick={loadMore}
                            loading={loading}
                        >
                            Voir plus
                        </Button>
                    )}
                </div>
            )}
        </section>
    );
}
