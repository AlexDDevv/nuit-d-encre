import { Link, Navigate, useParams } from "react-router-dom";
import { FaArrowLeftLong } from "react-icons/fa6";
import { LuBookmark, LuEye, LuLock } from "react-icons/lu";
import Banner from "@/components/UI/Banner/Banner";
import Button from "@/components/UI/Button/Button";
import EmptyStateCard from "@/components/UI/EmptyStateCard";
import { Skeleton } from "@/components/UI/skeleton/Skeleton";
import ReadingJournalSkeleton from "@/components/UI/skeleton/ReadingJournalSkeleton";
import BookCover from "@/components/sections/book/BookCover";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import LevelBadge from "@/components/sections/shared/LevelBadge";
import SectionHairline from "@/components/sections/shared/SectionHairline";
import ReadingHead from "@/components/sections/reading/ReadingHead";
import ReadingJournal from "@/components/sections/reading/ReadingJournal";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useReaderCarnet } from "@/hooks/readingSession/useReaderCarnet";
import { slugify } from "@/lib/utils";

/**
 * Carnet de lecture d'un autre lecteur, en lecture seule : avancement du
 * livre et séances, dont seules les notes qu'il a partagées sont lisibles.
 * Ouvert depuis le fil (« Lire dans son carnet »).
 */
export default function ReaderCarnet() {
    const { id, userBookId } = useParams<{ id: string; userBookId: string }>();
    const { user } = useAuthContext();
    const { reader, userBook, isPrivate, loading, error, refetch, journal } =
        useReaderCarnet(id, userBookId);

    const book = userBook?.book;
    // Son propre carnet se tient sur la fiche du livre.
    if (book && userBook?.user.id === user?.id) {
        return (
            <Navigate to={`/books/${book.id}-${slugify(book.title)}`} replace />
        );
    }

    const name = reader?.userName ?? "ce lecteur";
    const firstName = name.split(/\s+/)[0];
    const author = book
        ? `${book.author.firstname} ${book.author.lastname}`
        : "";
    const journalError = error ?? journal.error;

    return (
        <section className="max-w-330 mx-auto flex w-full flex-col gap-7 md:gap-10">
            <Button
                variant="underlineText"
                size="sm"
                to={`/profil/${id}`}
                leftIcon={<FaArrowLeftLong />}
                className="w-fit"
            >
                {reader ? `Profil de ${reader.userName}` : "Profil"}
            </Button>

            {/* lecteur */}
            <header className="flex items-center gap-3.5">
                {reader ? (
                    <ReaderAvatar
                        userName={reader.userName}
                        avatar={reader.avatar}
                        tone="gold"
                        spin="hover"
                        className="md:size-18 size-14 text-xl md:text-2xl"
                    />
                ) : (
                    <Skeleton className="md:size-18 size-14 rounded-full" />
                )}
                <div className="min-w-0">
                    <p className="text-xxs tracking-caps text-gold-muted mb-1 font-mono uppercase">
                        Carnet de lecture
                    </p>
                    <h1 className="font-quote text-foreground text-3xl font-medium leading-tight md:text-5xl">
                        Le carnet de {firstName}
                    </h1>
                    {reader && (
                        <p className="mt-1.5 flex items-center gap-2">
                            <Link
                                to={`/profil/${id}`}
                                className="text-primary font-body text-sm font-medium underline-offset-4 hover:underline"
                            >
                                {reader.userName}
                            </Link>
                            <LevelBadge level={reader.level} />
                        </p>
                    )}
                </div>
            </header>

            {isPrivate ? (
                <EmptyStateCard
                    align="center"
                    icon={
                        <LuLock
                            size={20}
                            className="text-primary"
                            aria-hidden="true"
                        />
                    }
                    title="Ce grimoire reste sous clé"
                    description={`La bibliothèque de ${name} est privée : son carnet de lecture n'est pas visible.`}
                />
            ) : (
                <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-8">
                    {/* livre et avancement */}
                    <div className="flex flex-col gap-5">
                        {book ? (
                            <Link
                                to={`/books/${book.id}-${slugify(book.title)}`}
                                className="focus-visible:ring-ring group flex min-h-11 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2"
                            >
                                <span className="bg-background h-16.5 relative w-11 shrink-0 overflow-hidden rounded-md">
                                    <BookCover
                                        coverUrl={book.coverUrl}
                                        title={book.title}
                                        author={author}
                                        compact
                                        className="absolute inset-0"
                                    />
                                </span>
                                <span className="min-w-0">
                                    <span className="font-quote text-foreground group-hover:text-primary block text-lg italic leading-snug transition-colors">
                                        {book.title}
                                    </span>
                                    <span className="text-muted-foreground font-body block text-xs">
                                        {author}
                                    </span>
                                </span>
                            </Link>
                        ) : (
                            loading && <Skeleton className="h-16.5 w-3/4" />
                        )}
                        {userBook && book && (
                            <ReadingHead
                                status={userBook.status}
                                readingNumber={userBook.readingNumber}
                                page={userBook.currentPage}
                                pageCount={book.pageCount}
                                startedAt={userBook.startedAt}
                                finishedAt={userBook.finishedAt}
                            />
                        )}
                    </div>

                    {/* journal */}
                    <div className="flex flex-col gap-3">
                        <SectionHairline label="Journal de lecture" />
                        {loading || journal.loading ? (
                            <ReadingJournalSkeleton />
                        ) : journalError ? (
                            <Banner
                                variant="error"
                                title="Le carnet ne s'est pas ouvert"
                                className="max-w-none"
                                action={{
                                    label: "Réessayer",
                                    ariaLabel: "Recharger le carnet",
                                    onClick: () => {
                                        refetch();
                                        void journal.refetch();
                                    },
                                }}
                            >
                                Le carnet de {firstName} n'a pas pu être chargé.
                                Réessayez dans un instant.
                            </Banner>
                        ) : journal.sessions.length === 0 ? (
                            <EmptyStateCard
                                align="center"
                                icon={
                                    <LuBookmark
                                        size={20}
                                        className="text-primary"
                                        aria-hidden="true"
                                    />
                                }
                                title="Pas encore de page notée"
                                description={`${firstName} n'a encore rien consigné sur ce livre.`}
                            />
                        ) : (
                            <>
                                <p className="text-muted-foreground font-body mb-1 flex items-start gap-1.5 text-xs">
                                    <LuEye
                                        size={13}
                                        aria-hidden="true"
                                        className="text-gold-muted mt-px shrink-0"
                                    />
                                    Seules les notes que {firstName} a choisi de
                                    partager apparaissent ici.
                                </p>
                                <ReadingJournal
                                    sessions={journal.sessions}
                                    currentReading={userBook?.readingNumber}
                                    finishedAt={userBook?.finishedAt}
                                />
                            </>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
