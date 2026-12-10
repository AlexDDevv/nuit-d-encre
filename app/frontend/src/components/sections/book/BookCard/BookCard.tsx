import TruncatedTooltip from "@/components/UI/Tooltip/TruncatedTooltip";
import { memo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    buildBookAriaLabel,
    cn,
    bookPath,
    authorPath,
    authorFullName,
} from "@/lib/utils";
import { formatShortLabelMap } from "@/lib/filterMaps";
import { bookCoverTransitionName } from "@/lib/coverTransition";
import {
    isPlainClick,
    cardLayer,
    linkedCardShell,
    stretchedLink,
} from "@/components/UI/cardShell";
import IncompleteChip from "@/components/UI/IncompleteChip";
import { BookCardProps } from "@/types/types";
import BookCover from "../BookCover";
import LibraryMark from "./LibraryMark";
import BookCardMeta from "./BookCardMeta";
import BookCardRating from "./BookCardRating";

/**
 * Carte livre du catalogue - variante « survol immersif ».
 * La couverture occupe tout le cadre (ratio 2:3) ; titre et auteur sont en
 * superposition, métadonnées et note se révélant au survol/focus. La carte mène
 * à la fiche du livre, le nom de l'auteur à la fiche auteur.
 */
function BookCard({ book, className, isInAuthorPage = false }: BookCardProps) {
    const navigate = useNavigate();
    const author = authorFullName(book.author);
    const bookHref = bookPath(book);
    const authorHref = authorPath(book.author);
    const ariaLabel = buildBookAriaLabel(book.title, book.author);
    const isCurrent = bookHref === window.location.pathname;
    const formatLabel = book.format
        ? formatShortLabelMap[book.format]
        : undefined;

    const coverRef = useRef<HTMLDivElement>(null);

    // La couverture ne reçoit son nom de transition qu'au clic : nommer toutes
    // les cartes créerait des doublons, que le navigateur refuse.
    // `from` : la fiche sait revenir à la page de liste d'où elle a été ouverte.
    const openBook = () => {
        const from = window.location.pathname + window.location.search;
        if (isCurrent || !coverRef.current) {
            return navigate(bookHref, { state: { from } });
        }
        coverRef.current.style.viewTransitionName = bookCoverTransitionName(
            book.id,
        );
        navigate(bookHref, {
            viewTransition: true,
            state: {
                from,
                cover: {
                    id: book.id,
                    title: book.title,
                    author,
                    coverUrl: book.coverUrl ?? null,
                },
            },
        });
    };
    // Un vrai lien : Ctrl/Cmd+clic et clic du milieu ouvrent un onglet ;
    // le clic ordinaire garde la transition de couverture.
    const handleBookClick = (e: React.MouseEvent) => {
        if (!isPlainClick(e)) return;
        e.preventDefault();
        openBook();
    };

    return (
        <div
            data-category="Livre"
            className={cn(linkedCardShell, "aspect-2/3", className)}
        >
            {/* couverture plein cadre (arrondi intérieur repris pour la transition,
                dont l'instantané ignore le découpage de la carte) */}
            <div
                ref={coverRef}
                className={cn(
                    cardLayer,
                    "cover-transition overflow-hidden rounded-[10px]",
                )}
            >
                <BookCover
                    coverUrl={book.coverUrl}
                    title={book.title}
                    author={author}
                    className="bg-background absolute inset-0"
                    imgClassName="transition-transform duration-500 group-hover:scale-105"
                />
            </div>

            {/* voile dégradé pour la lisibilité du texte */}
            <div className={cn(cardLayer, "cover-scrim pointer-events-none")} />

            {/* Pastilles au-dessus du lien étendu (bulle au survol) ; au
                toucher, l'appui les traverse et ouvre la fiche. */}
            {book.isIncomplete && (
                <div className="touch:pointer-events-none absolute left-2 top-2 z-10">
                    <IncompleteChip />
                </div>
            )}
            {book.isInLibrary && (
                <div className="touch:pointer-events-none absolute right-2 top-2 z-10">
                    <LibraryMark />
                </div>
            )}

            {/* contenu en bas */}
            <div className="flex flex-col gap-1 p-3.5">
                <h2 className="text-foreground font-title text-shadow-legible font-medium leading-snug">
                    <TruncatedTooltip>
                        <Link
                            to={bookHref}
                            onClick={handleBookClick}
                            aria-label={ariaLabel}
                            aria-current={isCurrent ? "page" : undefined}
                            className={cn(stretchedLink, "line-clamp-2")}
                        >
                            {book.title}
                        </Link>
                    </TruncatedTooltip>
                </h2>

                {!isInAuthorPage && (
                    <TruncatedTooltip>
                        <Link
                            to={authorHref}
                            aria-label={`Voir l'auteur ${author}`}
                            className="text-foreground/70 hover:text-primary focus-visible:ring-ring font-body wrap-anywhere relative z-10 -mx-1 line-clamp-2 w-fit self-start rounded-sm px-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2"
                        >
                            {author}
                        </Link>
                    </TruncatedTooltip>
                )}

                {/* méta + note révélées au survol / focus ; sans survol, la
                    note seule est affichée d'office (la méta reste à la fiche) */}
                <div className="touch:grid-rows-[1fr] touch:opacity-100 grid grid-rows-[0fr] opacity-0 transition-all duration-300 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100 group-hover:grid-rows-[1fr] group-hover:opacity-100">
                    <div className="overflow-hidden">
                        <div className="flex flex-col gap-1.5 pt-1.5">
                            <div className="touch:hidden empty:hidden">
                                <BookCardMeta
                                    category={book.category?.name}
                                    year={book.publishedYear}
                                    format={formatLabel}
                                />
                            </div>
                            <BookCardRating
                                averageRating={book.averageRating}
                                reviewCount={book.reviewCount}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default memo(BookCard);
