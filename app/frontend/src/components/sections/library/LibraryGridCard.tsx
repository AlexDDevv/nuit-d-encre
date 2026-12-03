import { shelfRemovalWarning } from "@/lib/readingSession";
import { useState } from "react";
import { Link } from "react-router-dom";
import { FaStar, FaTrashCan } from "react-icons/fa6";
import { LuBookmark } from "react-icons/lu";
import BookCover from "@/components/sections/book/BookCover";
import BookCardMeta from "@/components/sections/book/BookCard/BookCardMeta";
import BookCardRating from "@/components/sections/book/BookCard/BookCardRating";
import SelectBookStatus from "@/components/sections/book/SelectBookStatus";
import FavoriteBookModal from "@/components/sections/library/FavoriteBookModal";
import { ConfirmDialog } from "@/components/UI/ConfirmDialog";
import BookIdentity from "@/components/sections/book/BookIdentity";
import StatusPill from "@/components/sections/library/UI/StatusPill";
import FinishedAtField from "@/components/sections/library/UI/FinishedAtField";
import ReadingProgressLine from "@/components/sections/reading/ReadingProgressLine";
import ReadingNumberMark from "@/components/sections/reading/ReadingNumberMark";
import { cn, bookPath, authorPath, authorFullName } from "@/lib/utils";
import { formatShortLabelMap } from "@/lib/filterMaps";
import { BookCardLibraryProps } from "@/types/types";
import Button from "@/components/UI/Button";
import AddToListButton from "@/components/sections/bookList/AddToListButton";

/**
 * Carte de la vue Grille de la bibliothèque : couverture héros, favori (rang)
 * et statut incrustés, puis titre/auteur/méta/note et une rangée d'actions
 * (sélecteur de statut coloré + retrait avec confirmation).
 */
export default function LibraryGridCard({
    id,
    book,
    status,
    isFavorite = false,
    favoriteRank = null,
    onStatusChange,
    isUpdatingUserBook,
    finishedAt,
    onFinishedAtChange,
    handleDeleteUserBook,
    isDeletingUserBook,
    readOnly = false,
    readingNumber,
    currentPage,
    noteCount,
    onAddSession,
}: BookCardLibraryProps) {
    const [confirming, setConfirming] = useState(false);
    const [favOpen, setFavOpen] = useState(false);

    const author = authorFullName(book.author);
    const bookHref = bookPath(book);
    const authorHref = authorPath(book.author);
    const formatLabel = book.format
        ? formatShortLabelMap[book.format]
        : undefined;
    const isReading = status === "READING";

    return (
        <div
            className={cn(
                "bg-card hover:shadow-lift group relative flex flex-col rounded-xl border-2 transition-all duration-200",
                isFavorite
                    ? "border-primary/40 hover:border-primary/60"
                    : "border-border hover:border-primary/55",
            )}
        >
            {/* couverture */}
            <div className="bg-background aspect-2/3 relative overflow-hidden rounded-t-xl">
                <BookCover
                    coverUrl={book.coverUrl}
                    title={book.title}
                    author={author}
                    className="absolute inset-0"
                    imgClassName="transition-transform duration-500 group-hover:scale-[1.05]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-[linear-gradient(to_top,hsl(20_3%_9%/0.5),transparent)]" />

                {/* favori (haut-gauche) */}
                {readOnly ? (
                    isFavorite && (
                        <span
                            title={`Favori · rang ${favoriteRank}`}
                            className="text-primary-foreground border-primary/40 bg-primary/90 py-1.25 absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded-full border px-2 backdrop-blur-sm"
                        >
                            <FaStar size={12} aria-hidden="true" />
                            <span className="text-xxs font-mono font-medium leading-none">
                                {favoriteRank}
                            </span>
                        </span>
                    )
                ) : (
                    <button
                        type="button"
                        onClick={() => setFavOpen(true)}
                        aria-label={
                            isFavorite
                                ? `Favori, rang ${favoriteRank}. Gérer les favoris`
                                : "Ajouter aux favoris"
                        }
                        title={
                            isFavorite
                                ? `Favori · rang ${favoriteRank}`
                                : "Ajouter aux favoris"
                        }
                        className={cn(
                            "focus-visible:ring-ring py-1.25 absolute left-2 top-2 z-10 inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 backdrop-blur-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2",
                            isFavorite
                                ? "text-primary-foreground border-primary/40 bg-primary/90"
                                : "text-primary border-primary/35 bg-ink/72",
                        )}
                    >
                        <FaStar size={12} aria-hidden="true" />
                        {isFavorite && (
                            <span className="text-xxs font-mono font-medium leading-none">
                                {favoriteRank}
                            </span>
                        )}
                    </button>
                )}

                {/* retrait (haut-droite, mobile) : en grille à deux colonnes,
                    le sélecteur de statut garde toute la largeur de la carte */}
                {!readOnly && (
                    <button
                        type="button"
                        onClick={() => setConfirming(true)}
                        aria-label="Retirer de vos rayons"
                        className="focus-visible:ring-ring group/remove absolute right-0.5 top-0.5 z-10 grid size-11 cursor-pointer place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 sm:hidden"
                    >
                        <span className="text-error border-destructive/40 bg-ink/72 group-active/remove:bg-destructive/20 grid size-7 place-items-center rounded-full border backdrop-blur-sm">
                            <FaTrashCan
                                className="h-3 w-3"
                                aria-hidden="true"
                            />
                        </span>
                    </button>
                )}

                {/* statut (bas-gauche) */}
                <div className="absolute bottom-2 left-2 z-10">
                    <StatusPill status={status} />
                </div>
            </div>

            {/* corps */}
            <div className="flex flex-1 flex-col gap-1.5 p-3">
                <Link
                    to={bookHref}
                    className="text-foreground hover:text-primary focus-visible:ring-ring font-title line-clamp-2 min-h-[2.6em] rounded-sm text-base font-medium leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2"
                    title={book.title}
                >
                    {book.title}
                </Link>
                <Link
                    to={authorHref}
                    className="text-muted-foreground hover:text-primary focus-visible:ring-ring font-body -mx-1 w-fit rounded-sm px-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2"
                    aria-label={`Voir l'auteur ${author}`}
                >
                    {author}
                </Link>
                {isReading ? (
                    <>
                        <ReadingNumberMark readingNumber={readingNumber} />
                        <div className="mt-1">
                            <ReadingProgressLine
                                page={currentPage}
                                pageCount={book.pageCount}
                            />
                        </div>
                    </>
                ) : (
                    <>
                        <BookCardMeta
                            category={book.category?.name}
                            year={book.publishedYear}
                            format={formatLabel}
                        />
                        <div className="mt-0.5">
                            <BookCardRating
                                averageRating={book.averageRating}
                                reviewCount={book.reviewCount}
                            />
                        </div>
                    </>
                )}
                {status === "READ" && (
                    <FinishedAtField
                        userBookId={id}
                        finishedAt={finishedAt}
                        onChange={onFinishedAtChange}
                        disabled={isUpdatingUserBook}
                        readOnly={readOnly}
                        className="mt-1"
                    />
                )}

                {/* actions, alignées en bas de toutes les cartes de la rangée */}
                {!readOnly && <div aria-hidden="true" className="h-1" />}
                {!readOnly && (
                    <div className="border-hairline mt-auto flex flex-col gap-2 border-t border-dashed pt-2.5">
                        {isReading && onAddSession && (
                            <Button
                                variant="outline"
                                size="sm"
                                fullWidth
                                className="h-11 gap-1.5 px-2 text-xs sm:text-sm md:h-9"
                                leftIcon={<LuBookmark aria-hidden="true" />}
                                onClick={onAddSession}
                                ariaLabel={`Noter ma page de ${book.title}`}
                            >
                                Noter ma page
                            </Button>
                        )}
                        <div className="flex items-center gap-2">
                            <SelectBookStatus
                                value={status}
                                onChange={(newStatus) =>
                                    onStatusChange?.({
                                        userBookId: id,
                                        bookId: book.id,
                                        status: newStatus,
                                    })
                                }
                                disabled={isUpdatingUserBook}
                                colored
                                className="h-11 w-full min-w-0 flex-1 py-1 text-xs md:h-8"
                            />
                            <AddToListButton
                                variant="icon"
                                book={{
                                    id: book.id,
                                    title: book.title,
                                    coverUrl: book.coverUrl,
                                    author,
                                }}
                                className="size-11 shrink-0 md:size-8"
                            />
                            <Button
                                variant="destructiveGhost"
                                size="icon"
                                onClick={() => setConfirming(true)}
                                ariaLabel="Retirer de vos rayons"
                                className="size-8 max-sm:hidden"
                            >
                                <FaTrashCan
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={confirming}
                onCancel={() => setConfirming(false)}
                onConfirm={() => handleDeleteUserBook?.(id)}
                loading={isDeletingUserBook}
                title="Retirer de vos rayons ?"
                confirmLabel="Retirer"
                warning={shelfRemovalWarning(noteCount, readingNumber ?? 1)}
            >
                <BookIdentity
                    title={book.title}
                    author={author}
                    coverUrl={book.coverUrl}
                />
            </ConfirmDialog>

            {!readOnly && (
                <FavoriteBookModal
                    isOpen={favOpen}
                    onClose={() => setFavOpen(false)}
                    userBookId={id}
                    book={book}
                    isFavorite={isFavorite}
                    favoriteRank={favoriteRank}
                />
            )}
        </div>
    );
}
