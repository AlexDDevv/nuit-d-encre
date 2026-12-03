import { shelfRemovalWarning } from "@/lib/readingSession";
import { useState } from "react";
import { Link } from "react-router-dom";
import { FaStar, FaTrashCan } from "react-icons/fa6";
import { LuBookmark } from "react-icons/lu";
import BookCover from "@/components/sections/book/BookCover";
import BookCardRating from "@/components/sections/book/BookCard/BookCardRating";
import SelectBookStatus from "@/components/sections/book/SelectBookStatus";
import AddToListButton from "@/components/sections/bookList/AddToListButton";
import FavoriteBookModal from "@/components/sections/library/FavoriteBookModal";
import { ConfirmDialog } from "@/components/UI/ConfirmDialog";
import BookIdentity from "@/components/sections/book/BookIdentity";
import StatusPill from "@/components/sections/library/UI/StatusPill";
import FinishedAtField from "@/components/sections/library/UI/FinishedAtField";
import ReadingProgressLine from "@/components/sections/reading/ReadingProgressLine";
import ReadingNumberMark from "@/components/sections/reading/ReadingNumberMark";
import { cn, bookPath, authorPath, authorFullName } from "@/lib/utils";
import { BookCardLibraryProps } from "@/types/types";
import Button from "@/components/UI/Button";

/**
 * Ligne de la vue Liste de la bibliothèque : dense et scannable - petite
 * couverture, titre/auteur, catégorie, note, sélecteur de statut coloré et
 * actions (favori + retrait avec confirmation).
 */
export default function LibraryListRow({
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
    const isReading = status === "READING";
    const canAddSession = isReading && !readOnly && !!onAddSession;

    const favoriteButton = (
        <button
            type="button"
            onClick={() => setFavOpen(true)}
            aria-label={
                isFavorite
                    ? `Favori, rang ${favoriteRank}. Gérer les favoris`
                    : "Ajouter aux favoris"
            }
            className={cn(
                "focus-visible:ring-ring grid size-11 cursor-pointer place-items-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 sm:size-8",
                isFavorite
                    ? "border-primary/50 text-primary bg-primary/14"
                    : "border-border text-muted-foreground hover:text-primary hover:border-primary/40",
            )}
        >
            <FaStar className="h-3 w-3" aria-hidden="true" />
        </button>
    );
    const removeButton = (
        <Button
            variant="destructiveGhost"
            size="icon"
            onClick={() => setConfirming(true)}
            ariaLabel="Retirer de vos rayons"
            className="size-11 rounded-md sm:size-8"
        >
            <FaTrashCan className="h-3 w-3" aria-hidden="true" />
        </Button>
    );
    const addToListButton = (
        <AddToListButton
            variant="icon"
            book={{
                id: book.id,
                title: book.title,
                coverUrl: book.coverUrl,
                author,
            }}
            className="size-11 rounded-md sm:size-8"
        />
    );
    const addSessionButton = canAddSession && (
        <Button
            variant="outline"
            size="xs"
            className="h-11 gap-2 text-sm sm:h-9"
            leftIcon={<LuBookmark aria-hidden="true" />}
            onClick={onAddSession}
            ariaLabel={`Noter ma page de ${book.title}`}
        >
            Noter ma page
        </Button>
    );

    return (
        <div
            className={cn(
                "bg-card group relative flex flex-col overflow-hidden rounded-xl border-2 px-3 py-3 transition-colors duration-200 sm:px-4",
                isFavorite
                    ? "border-primary/38 hover:border-primary/55"
                    : "border-border hover:border-primary/45",
            )}
        >
            <div className="flex items-center gap-3.5 sm:gap-4">
                {/* couverture */}
                <Link
                    to={bookHref}
                    aria-label={`Voir ${book.title}`}
                    className="bg-background h-16.5 sm:h-19.5 sm:w-13 relative w-11 shrink-0 overflow-hidden rounded-md"
                >
                    <BookCover
                        coverUrl={book.coverUrl}
                        title={book.title}
                        author={author}
                        compact
                        className="absolute inset-0"
                    />
                    {isFavorite && (
                        <span
                            className="bg-primary text-primary-foreground py-0.75 text-xxs absolute -right-1 -top-1 inline-flex items-center gap-0.5 rounded-full px-1.5 font-mono font-medium shadow-sm"
                            title={`Favori · rang ${favoriteRank}`}
                        >
                            <FaStar size={9} aria-hidden="true" />{" "}
                            {favoriteRank}
                        </span>
                    )}
                </Link>

                {/* titre + auteur */}
                <div className="min-w-0 flex-1">
                    <Link
                        to={bookHref}
                        className="text-foreground hover:text-primary font-title block truncate text-sm font-medium transition-colors"
                        title={book.title}
                    >
                        {book.title}
                    </Link>
                    <Link
                        to={authorHref}
                        className="text-muted-foreground hover:text-primary font-body -mx-1 block max-w-full truncate rounded-sm px-1 text-xs transition-colors"
                        aria-label={`Voir l'auteur ${author}`}
                    >
                        {author}
                    </Link>
                    {isReading ? (
                        <div className="mt-1 flex flex-col gap-1.5">
                            <ReadingNumberMark readingNumber={readingNumber} />
                            <div className="sm:hidden">
                                <ReadingProgressLine
                                    page={currentPage}
                                    pageCount={book.pageCount}
                                />
                            </div>
                        </div>
                    ) : (
                        <p className="text-muted-foreground font-body mt-0.5 text-xs sm:hidden">
                            <span className="font-quote text-gold-muted italic">
                                {book.category?.name}
                            </span>{" "}
                            · {book.publishedYear}
                        </p>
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
                </div>
                <div className="flex items-center gap-20">
                    {isReading ? (
                        /* progression (sm+) */
                        <div className="hidden w-44 shrink-0 sm:block lg:w-56">
                            <ReadingProgressLine
                                page={currentPage}
                                pageCount={book.pageCount}
                            />
                        </div>
                    ) : (
                        /* catégorie (md+) */
                        <span className="font-quote text-gold-muted hidden shrink-0 truncate text-xs italic md:block">
                            {book.category?.name}
                        </span>
                    )}
                    <div className="flex items-center gap-5">
                        {/* note (lg+) */}
                        {!isReading && (
                            <div className="hidden shrink-0 lg:block">
                                <BookCardRating
                                    averageRating={book.averageRating}
                                    reviewCount={book.reviewCount}
                                />
                            </div>
                        )}

                        {/* statut (sm+) */}
                        <div className="hidden shrink-0 sm:block">
                            {readOnly ? (
                                <StatusPill status={status} />
                            ) : (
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
                                    className="min-w-37.5 h-8 w-full rounded-md text-xs"
                                />
                            )}
                        </div>

                        {/* actions */}
                        {readOnly ? (
                            isFavorite && (
                                <span
                                    title={`Favori · rang ${favoriteRank}`}
                                    className="border-primary/50 text-primary bg-primary/14 grid h-8 w-8 shrink-0 place-items-center rounded-md border"
                                >
                                    <FaStar
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                    />
                                </span>
                            )
                        ) : (
                            <div
                                className={cn(
                                    "shrink-0 items-center gap-2",
                                    canAddSession ? "hidden sm:flex" : "flex",
                                )}
                            >
                                {addSessionButton && (
                                    <span className="hidden sm:inline-flex">
                                        {addSessionButton}
                                    </span>
                                )}
                                {addToListButton}
                                {favoriteButton}
                                {removeButton}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* actions sous la ligne (mobile, livre en cours) */}
            {canAddSession && (
                <div className="border-hairline mt-3 flex items-center gap-2 border-t border-dashed pt-3 sm:hidden">
                    <span className="flex flex-1 [&>*]:flex-1">
                        {addSessionButton}
                    </span>
                    {addToListButton}
                    {favoriteButton}
                    {removeButton}
                </div>
            )}

            {!readOnly && (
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
            )}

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
