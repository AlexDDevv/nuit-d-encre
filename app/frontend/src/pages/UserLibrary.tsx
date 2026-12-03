import { authorFullName } from "@/lib/utils";
import { parseGraphQLError } from "@/utils/graphql-error";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
    BOOK_LIST_PARAM,
    PAGE_PARAM,
    STATUS_PARAM,
    withListParam,
} from "@/lib/listNavigation";
import { LIBRARY_LISTS_VIEW, LIBRARY_VIEW_PARAM } from "@/lib/bookList";
import { parseStatusParam } from "@/lib/filterMaps";
import { useQuery } from "@apollo/client";
import { FaXmark } from "react-icons/fa6";
import { LuBookOpen, LuList } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import EmptyStateCard from "@/components/UI/EmptyStateCard";
import StatChip from "@/components/UI/StatChip";
import SegmentedTabs from "@/components/UI/SegmentedTabs";
import LibraryControlBar from "@/components/sections/library/UI/LibraryControlBar";
import BookListStatChips from "@/components/sections/bookList/BookListStatChips";
import LibraryBookLists from "@/components/sections/bookList/LibraryBookLists";
import SelectBookListFilter from "@/components/sections/bookList/SelectBookListFilter";
import { useMyBookLists } from "@/hooks/bookList/useBookLists";
import LibraryGridCard from "@/components/sections/library/LibraryGridCard";
import LibraryListRow from "@/components/sections/library/LibraryListRow";
import BookShelf from "@/components/sections/library/BookShelf";
import ReadingSessionDialog from "@/components/sections/reading/ReadingSessionDialog";
import LayoutButtons from "@/components/sections/library/UI/LayoutButtons";
import StatusFilterSegments from "@/components/sections/library/UI/StatusFilterSegments";
import SelectCategory from "@/components/sections/book/SelectCategory";
import Pagination from "@/components/UI/Pagination";
import { useUserBooksData } from "@/hooks/userBook/useUserBooksData";
import { useUserBookStatusCounts } from "@/hooks/userBook/useUserBookStatusCounts";
import { useUserBookMutations } from "@/hooks/userBook/useUserBookMutations";
import { useToast } from "@/hooks/toast/useToast";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { GET_USER_PROFILE } from "@/graphql/user/profile";
import {
    GRAPHQL_ERROR_CODES,
    hasGraphQLErrorCode,
    isNotFoundError,
} from "@/lib/graphqlErrors";
import { STATUS_COLORS } from "@/constants/bookStatus";
import {
    BookCardLibraryProps,
    LayoutOptionsValue,
    LibraryView,
    SegmentedOption,
    ReadingSessionTarget,
    UserBookStatus,
} from "@/types/types";

const STATUS_STATS: { value: UserBookStatus; label: string }[] = [
    { value: "TO_READ", label: "À lire" },
    { value: "READING", label: "En cours" },
    { value: "READ", label: "Lu" },
    { value: "PAUSED", label: "En pause" },
    { value: "ABANDONED", label: "Abandonné" },
];

const VIEW_OPTIONS: SegmentedOption<LibraryView>[] = [
    { value: "books", label: "Livres", icon: LuBookOpen },
    { value: "lists", label: "Listes", icon: LuList },
];

/**
 * Bibliothèque : la sienne sur /library, celle d'un autre lecteur en lecture
 * seule sur /profil/:id/bibliotheque (si son propriétaire la partage).
 */
export default function UserLibrary() {
    const { id: ownerId } = useParams<{ id: string }>();
    const { user: currentUser } = useAuthContext();
    const readOnly = !!ownerId && ownerId !== currentUser?.id;
    const libraryUserId = readOnly ? ownerId : undefined;

    const { data: ownerData } = useQuery(GET_USER_PROFILE, {
        variables: { id: ownerId },
        skip: !readOnly,
    });
    const ownerName: string | undefined = ownerData?.getUserProfile?.userName;

    const [layout, setLayout] = useState<LayoutOptionsValue>("grid");
    // Saisie rapide : une seule feuille pour toute la page, clé remontée à
    // chaque ouverture pour repartir d'un formulaire vierge.
    const [sessionDialog, setSessionDialog] = useState<{
        key: number;
        open: boolean;
        target: ReadingSessionTarget | null;
    }>({ key: 0, open: false, target: null });
    const openSessionDialog = (userBook: BookCardLibraryProps) =>
        setSessionDialog((d) => ({
            key: d.key + 1,
            open: true,
            target: {
                userBookId: userBook.id,
                bookId: userBook.book.id,
                status: userBook.status,
                readingNumber: userBook.readingNumber ?? 1,
                title: userBook.book.title,
                author: authorFullName(userBook.book.author),
                pageCount: userBook.book.pageCount,
            },
        }));

    const [deletingUserBookId, setDeletingUserBookId] = useState<string | null>(
        null,
    );
    const [searchParams, setSearchParams] = useSearchParams();
    const { showToast } = useToast();

    const {
        userBooks,
        totalCount,
        currentPage,
        setCurrentPage,
        PER_PAGE,
        userBooksError,
    } = useUserBooksData({ mode: "library", userId: libraryUserId });

    const { counts, countByStatus } = useUserBookStatusCounts(libraryUserId);

    // Ses listes ne se montrent que dans sa propre bibliothèque.
    const view: LibraryView =
        !readOnly && searchParams.get(LIBRARY_VIEW_PARAM) === LIBRARY_LISTS_VIEW
            ? "lists"
            : "books";
    const myLists = useMyBookLists(undefined, view !== "lists");
    const changeView = (next: LibraryView) => {
        const newParams = new URLSearchParams();
        if (next === "lists") {
            newParams.set(LIBRARY_VIEW_PARAM, LIBRARY_LISTS_VIEW);
        }
        setSearchParams(newParams, { preventScrollReset: true });
    };

    const selectedStatus = parseStatusParam(searchParams.get(STATUS_PARAM));
    const hasCategory = !!searchParams.get("categoryId");
    const hasList = !!searchParams.get(BOOK_LIST_PARAM);
    const hasAnyFilter = !!selectedStatus || hasCategory || hasList;

    const handleStatusChange = (statusEnum: UserBookStatus | "") =>
        setSearchParams(
            withListParam(searchParams, STATUS_PARAM, statusEnum || null),
            { preventScrollReset: true },
        );

    const clearAllFilters = () => {
        const newParams = new URLSearchParams(searchParams);
        newParams.delete("category");
        newParams.delete("categoryId");
        newParams.delete(STATUS_PARAM);
        newParams.delete(BOOK_LIST_PARAM);
        newParams.delete(PAGE_PARAM);
        setSearchParams(newParams, { preventScrollReset: true });
    };

    const { updateUserBook, isUpdatingUserBook, deleteUserBook } =
        useUserBookMutations();

    const handleStatusBookChange = async ({
        userBookId,
        status,
    }: {
        userBookId: string;
        status: UserBookStatus;
    }) => {
        try {
            await updateUserBook({ id: userBookId, status });
            showToast({
                type: "success",
                title: "Succès",
                description:
                    "La modification du statut de votre livre a bien été prise en compte !",
            });
        } catch {
            showToast({
                type: "error",
                title: "Erreur",
                description:
                    "La modification du statut de votre livre a échoué...",
            });
        }
    };

    const handleFinishedAtChange = async (
        userBookId: string,
        finishedAt: string | null,
    ) => {
        try {
            await updateUserBook({ id: userBookId, finishedAt });
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "updateUserBook",
            );
            showToast({ type: "error", title, description });
        }
    };

    const handleDeleteUserBook = async (userBookId: string) => {
        setDeletingUserBookId(userBookId);
        try {
            await deleteUserBook(userBookId);
        } finally {
            setDeletingUserBookId(null);
        }
    };

    // Après tous les hooks : la Response levée est captée par le routeur.
    if (readOnly && userBooksError) {
        if (
            hasGraphQLErrorCode(userBooksError, GRAPHQL_ERROR_CODES.forbidden)
        ) {
            throw new Response("Cette bibliothèque est privée", {
                status: 403,
            });
        }
        if (isNotFoundError(userBooksError)) {
            throw new Response("Lecteur introuvable", { status: 404 });
        }
        throw new Response("Impossible de charger la bibliothèque", {
            status: 500,
        });
    }

    return (
        <section className="max-w-330 mx-auto flex w-full flex-col gap-8">
            {/* ── EN-TÊTE ÉDITORIAL ── */}
            <header>
                <div className="mb-3 flex items-center gap-2.5">
                    <span className="bg-primary/50 h-px w-8" />
                    {readOnly ? (
                        <Link
                            to={`/profil/${ownerId}`}
                            className="hover:text-primary focus-visible:ring-ring font-quote text-gold-muted rounded-sm text-sm italic tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2"
                        >
                            La collection de {ownerName ?? "ce lecteur"}
                        </Link>
                    ) : (
                        <span className="font-quote text-gold-muted text-sm italic tracking-wide">
                            Votre collection
                        </span>
                    )}
                </div>
                <h1 className="text-foreground font-quote text-balance text-5xl leading-none">
                    {readOnly ? "Ses rayons" : "Vos rayons"}
                </h1>
                <p className="text-muted-foreground font-quote mt-4 max-w-2xl text-base italic leading-relaxed">
                    {readOnly
                        ? "Les ouvrages de sa collection, rangés, repris, mis de côté ou attendus à la chandelle."
                        : "Les ouvrages que vous avez fait entrer dans la maison, rangés, repris, mis de côté ou attendus à la chandelle."}
                </p>

                {!readOnly && (
                    <SegmentedTabs<LibraryView>
                        ariaLabel="Contenu de vos rayons"
                        value={view}
                        onChange={changeView}
                        options={VIEW_OPTIONS}
                        className="mt-6 w-full sm:w-fit"
                        fullWidth
                    />
                )}

                {view === "lists" ? (
                    <BookListStatChips lists={myLists.lists} />
                ) : (
                    counts.total > 0 && (
                        <div className="mt-6 flex flex-wrap items-center gap-2.5">
                            <StatChip
                                value={counts.total}
                                label={`ouvrage${counts.total > 1 ? "s" : ""} en tout`}
                                primary
                            />
                            {STATUS_STATS.map((s) => (
                                <StatChip
                                    key={s.value}
                                    value={countByStatus[s.value]}
                                    label={s.label}
                                    dotClass={STATUS_COLORS[s.value].dot}
                                />
                            ))}
                        </div>
                    )
                )}
            </header>

            {view === "lists" ? (
                <LibraryBookLists
                    lists={myLists.lists}
                    loading={myLists.loading}
                    error={myLists.error}
                    onRetry={() => void myLists.refetch()}
                />
            ) : (
                <>
                    {/* ── BARRE DE CONTRÔLE ── */}
                    <LibraryControlBar>
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                            <StatusFilterSegments
                                selectedStatus={selectedStatus}
                                onStatusChange={handleStatusChange}
                                countByStatus={countByStatus}
                                total={counts.total}
                            />
                            <div className="flex items-center gap-2">
                                <SelectCategory />
                                {!readOnly && <SelectBookListFilter />}
                                {hasAnyFilter && (
                                    <button
                                        type="button"
                                        onClick={clearAllFilters}
                                        className="text-muted-foreground hover:text-primary focus-visible:ring-ring font-body inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2"
                                    >
                                        <FaXmark size={13} aria-hidden="true" />{" "}
                                        Tout effacer
                                    </button>
                                )}
                                <span className="bg-border hidden h-7 w-px lg:inline" />
                                <LayoutButtons
                                    activeLayout={layout}
                                    onLayoutChange={setLayout}
                                />
                            </div>
                        </div>
                    </LibraryControlBar>

                    {/* aucun livre en cours : invitation à en ouvrir un */}
                    {!readOnly &&
                        selectedStatus === "READING" &&
                        counts.total > 0 &&
                        countByStatus.READING === 0 && (
                            <EmptyStateCard
                                align="center"
                                icon={
                                    <LuBookOpen
                                        size={20}
                                        className="text-primary"
                                        aria-hidden="true"
                                    />
                                }
                                title="Aucun livre ouvert à la chandelle"
                                description={
                                    <span className="flex flex-col items-center gap-4">
                                        Passez un ouvrage de vos rayons « En
                                        cours » pour noter vos pages au fil des
                                        veillées.
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            onClick={clearAllFilters}
                                        >
                                            Voir tous vos rayons
                                        </Button>
                                    </span>
                                }
                            />
                        )}

                    {layout === "shelf" ? (
                        <div className="max-w-180 grid w-full auto-rows-min grid-cols-[repeat(auto-fill,7rem)] items-start justify-start gap-10">
                            {userBooks.map((userBook: BookCardLibraryProps) => (
                                <BookShelf
                                    key={userBook.id}
                                    book={userBook.book}
                                    status={userBook.status}
                                    finishedAt={userBook.finishedAt}
                                    isFavorite={userBook.isFavorite}
                                    favoriteRank={userBook.favoriteRank}
                                />
                            ))}
                        </div>
                    ) : layout === "grid" ? (
                        <div className="stagger-in grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5">
                            {userBooks.map((userBook: BookCardLibraryProps) => (
                                <LibraryGridCard
                                    key={userBook.id}
                                    id={userBook.id}
                                    book={userBook.book}
                                    status={userBook.status}
                                    isFavorite={userBook.isFavorite}
                                    favoriteRank={userBook.favoriteRank}
                                    layout={layout}
                                    onStatusChange={handleStatusBookChange}
                                    isUpdatingUserBook={isUpdatingUserBook}
                                    finishedAt={userBook.finishedAt}
                                    readingNumber={userBook.readingNumber}
                                    currentPage={userBook.currentPage}
                                    noteCount={userBook.noteCount}
                                    onFinishedAtChange={handleFinishedAtChange}
                                    handleDeleteUserBook={handleDeleteUserBook}
                                    isDeletingUserBook={
                                        deletingUserBookId === userBook.id
                                    }
                                    readOnly={readOnly}
                                    onAddSession={() =>
                                        openSessionDialog(userBook)
                                    }
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="stagger-in flex flex-col gap-3">
                            {userBooks.map((userBook: BookCardLibraryProps) => (
                                <LibraryListRow
                                    key={userBook.id}
                                    id={userBook.id}
                                    book={userBook.book}
                                    status={userBook.status}
                                    isFavorite={userBook.isFavorite}
                                    favoriteRank={userBook.favoriteRank}
                                    layout={layout}
                                    onStatusChange={handleStatusBookChange}
                                    isUpdatingUserBook={isUpdatingUserBook}
                                    finishedAt={userBook.finishedAt}
                                    readingNumber={userBook.readingNumber}
                                    currentPage={userBook.currentPage}
                                    noteCount={userBook.noteCount}
                                    onFinishedAtChange={handleFinishedAtChange}
                                    handleDeleteUserBook={handleDeleteUserBook}
                                    isDeletingUserBook={
                                        deletingUserBookId === userBook.id
                                    }
                                    readOnly={readOnly}
                                    onAddSession={() =>
                                        openSessionDialog(userBook)
                                    }
                                />
                            ))}
                        </div>
                    )}
                    {sessionDialog.target && (
                        <ReadingSessionDialog
                            key={sessionDialog.key}
                            isOpen={sessionDialog.open}
                            onClose={() =>
                                setSessionDialog((d) => ({ ...d, open: false }))
                            }
                            target={sessionDialog.target}
                        />
                    )}
                    <Pagination
                        className="mx-auto my-0 w-max"
                        currentPage={currentPage}
                        totalCount={totalCount}
                        perPage={PER_PAGE.library}
                        onPageChange={setCurrentPage}
                    />
                </>
            )}
        </section>
    );
}
