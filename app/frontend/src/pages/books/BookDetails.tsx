import { LuImagePlus } from "react-icons/lu";
import PageTitle from "@/components/UI/PageTitle";
import { Link, useParams, useNavigate } from "react-router-dom";
import { FaArrowLeftLong, FaBook, FaQuoteLeft } from "react-icons/fa6";
import Button from "@/components/UI/Button/Button";
import Banner from "@/components/UI/Banner/Banner";
import XpPill from "@/components/UI/Banner/XpPill";
import SelectBookStatus from "@/components/sections/book/SelectBookStatus";
import FinishedAtField from "@/components/sections/library/UI/FinishedAtField";
import BookQuotes from "@/components/sections/quote/BookQuotes";
import AddToListButton from "@/components/sections/bookList/AddToListButton";
import BookListsForBook from "@/components/sections/bookList/BookListsForBook";
import BookReviews from "@/components/sections/book/BookReviews";
import MyReadingBlock from "@/components/sections/reading/MyReadingBlock";
import BookCard from "@/components/sections/book/BookCard/BookCard";
import EstablishedCover from "@/components/sections/book/detail/EstablishedCover";
import BookNotice from "@/components/sections/book/detail/BookNotice";
import BookStatChips from "@/components/sections/book/detail/BookStatChips";
import SectionLead from "@/components/sections/book/detail/SectionLead";
import BookDetailsSkeleton from "@/components/UI/skeleton/BookDetailsSkeleton";
import Diamond from "@/components/UI/Diamond";
import CollectionSeam from "@/components/sections/shared/CollectionSeam";
import SummaryWithNotice from "@/components/sections/shared/SummaryWithNotice";
import FicheManagementBar from "@/components/sections/shared/FicheManagementBar";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useBookData } from "@/hooks/book/useBookData";
import { useUserBookMutations } from "@/hooks/userBook/useUserBookMutations";
import { useBookMutations } from "@/hooks/book/useBookMutations";
import { useToast } from "@/hooks/toast/useToast";
import { authorPath, authorFullName } from "@/lib/utils";
import { formatLabelMap } from "@/lib/filterMaps";
import { parseGraphQLError } from "@/utils/graphql-error";
import { UserBookStatus } from "@/types/types";
import { isNotFoundError } from "@/lib/graphqlErrors";
import { scrollToAnchor } from "@/lib/scroll";
import { useListReturn } from "@/hooks/pagination/useListReturn";

export default function BookDetails() {
    const {
        createUserBook,
        isCreatingUserBook,
        updateUserBook,
        changeFinishedAt,
        isUpdatingUserBook,
    } = useUserBookMutations();
    const navigate = useNavigate();
    const catalogueReturn = useListReturn("/books");
    const { deleteBook, isDeletingBook, findBookCover, isFindingBookCover } =
        useBookMutations();
    const { showToast } = useToast();
    const { slug } = useParams<{ slug: string }>();
    const { user } = useAuthContext();

    if (!slug) {
        throw new Response("Book not found", { status: 404 });
    }

    const idStr = slug.slice(0, 36);
    const id = idStr;

    const { book, isLoadingBook, bookError } = useBookData(id);

    if (isLoadingBook) {
        return <BookDetailsSkeleton />;
    }

    if (bookError) {
        if (isNotFoundError(bookError)) {
            throw new Response("Book not found", { status: 404 });
        }

        throw new Response("Error loading book", { status: 500 });
    }

    if (!book) {
        throw new Response("Book not found", { status: 404 });
    }

    const isOwner = user && book.user?.id === user.id;
    const isAdmin = user && user.role === "admin";
    const canEdit = !!user && (isOwner || isAdmin);
    const canDelete = !!user && isAdmin;

    const author = authorFullName(book.author);
    const authorHref = authorPath(book.author);
    const formatLabel = book.format ? formatLabelMap[book.format] : null;
    const isExcerpt = book.summary.length > 200;
    const sameAuthorBooks = (book.author.books ?? []).filter(
        (b) => b.id !== book.id,
    );
    // Le bandeau n'affiche que les derniers livres de l'auteur (borne serveur) :
    // au-delà, un lien mène à sa page, qui les liste tous.
    const authorBookCount = book.author.bookCount ?? 0;
    const hasMoreAuthorBooks = authorBookCount > sameAuthorBooks.length + 1;

    // Entrée de bibliothèque du lecteur : on la met à jour si elle existe,
    // sinon le premier statut choisi ajoute le livre.
    const userBook = book.myUserBook ?? null;
    const isSavingStatus = isCreatingUserBook || isUpdatingUserBook;

    const handleStatusChange = async (newStatus: UserBookStatus) => {
        const context = userBook ? "updateUserBook" : "createUserBook";
        try {
            if (userBook) {
                await updateUserBook({ id: userBook.id, status: newStatus });
            } else {
                await createUserBook({ bookId: id, status: newStatus });
            }
            showToast({
                type: "success",
                title: "Succès",
                description: userBook
                    ? "Le statut de votre lecture a bien été mis à jour."
                    : "Le livre a bien été ajouté à votre bibliothèque !",
            });
        } catch (error) {
            const { title, description } = parseGraphQLError(error, context);
            showToast({ type: "error", title, description });
        }
    };

    const handleDeleteBook = async () => {
        try {
            await deleteBook(book.id);
            showToast({
                type: "success",
                title: "Le livre a bien été supprimé !",
                description:
                    "Vous allez être redirigé vers la page d'accueil pour poursuivre votre navigation.",
            });
            navigate("/books");
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "deleteBook",
            );
            showToast({ type: "error", title, description });
        }
    };

    const handleFindCover = async () => {
        try {
            await findBookCover(book.id);
            showToast({
                type: "success",
                title: "Couverture trouvée",
                description: "La couverture du livre a été ajoutée.",
            });
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "findBookCover",
            );
            showToast({ type: "error", title, description });
        }
    };

    const showCompletionBanner = !!isOwner && !!book.isIncomplete;

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-16">
            <PageTitle>
                {author ? `${book.title}, ${author}` : book.title}
            </PageTitle>
            {showCompletionBanner && (
                <Banner
                    variant="completion"
                    title="Ce livre a été importé automatiquement et certaines informations sont manquantes."
                    action={{
                        label: "Compléter",
                        to: `/books/update/${book.id}`,
                        ariaLabel: `Modifier le livre ${book.title} pour compléter ses informations`,
                        xp: 50,
                    }}
                >
                    Complète-les pour gagner <XpPill amount={50} /> et faire
                    entrer cet ouvrage dans la collection.
                </Banner>
            )}
            {/* retour */}
            <Button
                variant="underlineText"
                size="sm"
                to={catalogueReturn.to}
                onClick={catalogueReturn.onClick}
                ariaLabel="Retourner au catalogue"
                leftIcon={<FaArrowLeftLong />}
                className="w-fit"
            >
                Catalogue
            </Button>

            {/* couture « chez nous » */}
            <CollectionSeam
                icon={<FaBook size={12} aria-hidden="true" />}
                label="Dans la collection - chez nous"
            />

            {/* HÉRO */}
            <div className="grid gap-10 sm:gap-12 md:grid-cols-[300px_1fr] md:items-start">
                <div className="md:pt-2">
                    <EstablishedCover book={book} />
                </div>

                <div className="flex min-w-0 flex-col gap-6">
                    <div className="flex flex-col gap-3">
                        <p className="font-quote text-gold-muted text-sm italic">
                            Un ouvrage de notre bibliothèque
                        </p>
                        <h1 className="text-foreground font-quote text-balance text-4xl leading-[1.04]">
                            {book.title}
                        </h1>
                        <p className="text-foreground/90 font-body text-sm">
                            par{" "}
                            <Link
                                to={authorHref}
                                aria-label={`Voir la fiche de ${author}`}
                                className="text-foreground hover:text-primary decoration-primary/40 hover:decoration-primary focus-visible:ring-ring font-quote rounded-sm text-lg italic underline decoration-dotted underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2"
                            >
                                {author}
                            </Link>
                        </p>
                    </div>

                    {/* résumé tronqué + lire la suite */}
                    <div className="max-w-125 relative">
                        <FaQuoteLeft
                            size={18}
                            className="text-primary absolute -left-1 -top-1 opacity-40"
                            aria-hidden="true"
                        />
                        <p className="text-foreground/85 font-quote pl-7 italic">
                            {isExcerpt
                                ? `${book.summary.substring(0, 200)}… `
                                : `${book.summary} `}
                            {isExcerpt && (
                                <a
                                    href="#summary"
                                    onClick={scrollToAnchor}
                                    className="text-primary hover:text-foreground focus-visible:ring-ring font-body rounded-sm text-sm font-bold not-italic underline decoration-dotted underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2"
                                >
                                    Lire la suite
                                </a>
                            )}
                        </p>
                    </div>

                    {/* méta en ligne */}
                    <div className="text-muted-foreground font-body flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                        <span className="font-quote text-gold-muted italic">
                            {book.category.name}
                        </span>
                        <Diamond />
                        <span>{book.publishedYear}</span>
                        {book.pageCount > 0 && (
                            <>
                                <Diamond />
                                <span>{book.pageCount} pages</span>
                            </>
                        )}
                        {formatLabel && (
                            <>
                                <Diamond />
                                <span>{formatLabel}</span>
                            </>
                        )}
                    </div>

                    <BookStatChips book={book} />

                    {/* statut de lecture - select existant, sans label */}
                    <div className="mt-2 flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-3">
                            <SelectBookStatus
                                value={userBook?.status}
                                onChange={handleStatusChange}
                                disabled={isSavingStatus}
                            />
                            <AddToListButton
                                book={{
                                    id: book.id,
                                    title: book.title,
                                    coverUrl: book.coverUrl,
                                    author,
                                }}
                            />
                        </div>
                        {userBook?.status === "READ" && (
                            <FinishedAtField
                                userBookId={userBook.id}
                                finishedAt={userBook.finishedAt}
                                onChange={changeFinishedAt}
                                disabled={isSavingStatus}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* RÉSUMÉ COMPLET + NOTICE */}
            <SummaryWithNotice
                summary={book.summary}
                notice={(wide) => <BookNotice book={book} wide={wide} />}
            />

            {/* CARNET DE LECTURE (livre dans la bibliothèque du lecteur) */}
            {userBook && (
                <MyReadingBlock
                    userBook={userBook}
                    bookId={book.id}
                    title={book.title}
                    author={author}
                    pageCount={book.pageCount}
                />
            )}

            {/* CRITIQUES (+ recommandation) */}
            <BookReviews book={book} />

            {/* CITATIONS (vitrine des passages relevés) */}
            <BookQuotes book={book} />

            {/* LISTES DES LECTEURS (publiques, au moins deux livres) */}
            <BookListsForBook bookId={book.id} />

            {/* DÉCOUVERTE - du même auteur (carrousel de cartes overlay) */}
            {sameAuthorBooks.length > 0 && (
                <section>
                    <SectionLead
                        kicker="De la même plume"
                        title={`Du même auteur - ${author}`}
                        right={
                            hasMoreAuthorBooks && (
                                <Button
                                    variant="underlineText"
                                    size="sm"
                                    to={authorHref}
                                    ariaLabel={`Voir les ${authorBookCount} livres de ${author}`}
                                >
                                    Voir ses {authorBookCount} livres
                                </Button>
                            )
                        }
                    />
                    {/* Défile en largeur dans son bandeau, pas la page ; le
                        rembourrage laisse la place au survol (agrandissement,
                        ombre) et à l'anneau de focus. */}
                    <div className="-mx-3 -my-3 flex snap-x snap-mandatory scroll-px-3 gap-5 overflow-x-auto px-3 py-3">
                        {sameAuthorBooks.map((b) => (
                            <div
                                key={b.id}
                                className="w-44 shrink-0 snap-start"
                            >
                                <BookCard
                                    book={{ ...b, author: book.author }}
                                    className="w-full"
                                    isInAuthorPage
                                />
                            </div>
                        ))}
                    </div>
                </section>
            )}
            {/* DÉCOUVERTE - « Dans la même catégorie » : à traiter ultérieurement. */}

            {/* GESTION DE LA FICHE (propriétaire / admin) */}
            <FicheManagementBar
                canEdit={!!canEdit}
                canDelete={!!canDelete}
                editTo={`/books/update/${book.id}`}
                editLabel="Modifier le livre"
                editAriaLabel={`Modifier le livre ${book.title} de ${author}`}
                onDelete={handleDeleteBook}
                isDeleting={isDeletingBook}
                deleteAriaLabel={`Supprimer le livre ${book.title} de ${author} en tant qu'administrateur`}
            >
                {canEdit && !book.coverUrl && (
                    <Button
                        ariaLabel={`Chercher une couverture pour le livre ${book.title} dans Open Library et Google Books`}
                        variant="outline"
                        size="sm"
                        leftIcon={<LuImagePlus size={16} />}
                        onClick={handleFindCover}
                        loading={isFindingBookCover}
                        disabled={isFindingBookCover}
                    >
                        Chercher une couverture
                    </Button>
                )}
            </FicheManagementBar>
        </div>
    );
}
