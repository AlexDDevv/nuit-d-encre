import PageTitle from "@/components/UI/PageTitle";
import { authorFullName, cn } from "@/lib/utils";
import {
    COVER_GRID,
    LIST_STACK,
    SHELF_GRID,
} from "@/components/sections/shared/catalog";
import { LibraryBooksSkeleton } from "@/components/UI/skeleton/LibrarySkeleton";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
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
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import PageHeader from "@/components/sections/shared/PageHeader";
import EmptyLibrary from "@/components/sections/libraryImport/EmptyLibrary";
import ImportLink from "@/components/sections/libraryImport/ImportLink";
import RunningImportBanner from "@/components/sections/libraryImport/RunningImportBanner";
import { useLibraryImport } from "@/hooks/libraryImport/useLibraryImport";
import { useIsBelow } from "@/hooks/responsive/useMediaQuery";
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
        refetchUserBooks,
        isLoadingUserBooks,
    } = useUserBooksData({ mode: "library", userId: libraryUserId });

    const {
        counts,
        countByStatus,
        isLoadingCounts,
        countsError,
        refetchCounts,
    } = useUserBookStatusCounts(libraryUserId);
    const isPhone = useIsBelow("md");
    const latestImport = useLibraryImport({ skip: readOnly });
    const { libraryImport, isRunning: isImporting } = latestImport;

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

    const {
        updateUserBook,
        changeFinishedAt,
        isUpdatingUserBook,
        deleteUserBook,
    } = useUserBookMutations();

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

    const handleDeleteUserBook = async (userBookId: string) => {
        setDeletingUserBookId(userBookId);
        try {
            await deleteUserBook(userBookId);
        } finally {
            setDeletingUserBookId(null);
        }
    };

    // Filtre vers une liste supprimée (lien gardé, autre onglet) : on le
    // retire plutôt que de laisser la bibliothèque en erreur.
    const staleListFilter =
        !readOnly && hasList && isNotFoundError(userBooksError);
    useEffect(() => {
        if (!staleListFilter) return;
        setSearchParams(withListParam(searchParams, BOOK_LIST_PARAM, null), {
            replace: true,
            preventScrollReset: true,
        });
    }, [staleListFilter, searchParams, setSearchParams]);

    const loadError =
        !readOnly && !staleListFilter && (userBooksError ?? countsError);
    const isEmpty =
        !readOnly && !isLoadingCounts && !countsError && counts.total === 0;
    // Remplacé par la bannière de suivi pendant un import, et par la carte
    // des rayons vides tant qu'il n'y a pas de livre.
    const importLink = view === "books" &&
        !readOnly &&
        counts.total > 0 &&
        !latestImport.isUnknown &&
        !isImporting && <ImportLink />;
    const importBanner = isImporting && libraryImport && (
        <RunningImportBanner progress={libraryImport.progress} />
    );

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
            <PageTitle>
                {readOnly
                    ? `Bibliothèque de ${ownerName ?? "ce lecteur"}`
                    : "Votre bibliothèque"}
            </PageTitle>
            {/* ── EN-TÊTE ÉDITORIAL ── */}
            <PageHeader
                size="lg"
                kicker={
                    readOnly
                        ? `La collection de ${ownerName ?? "ce lecteur"}`
                        : "Votre collection"
                }
                kickerTo={readOnly ? `/profil/${ownerId}` : undefined}
                title={readOnly ? "Ses rayons" : "Vos rayons"}
                lead={
                    readOnly
                        ? "Les ouvrages de sa collection, rangés, repris, mis de côté ou attendus à la chandelle."
                        : "Les ouvrages que vous avez fait entrer dans la maison, rangés, repris, mis de côté ou attendus à la chandelle."
                }
                aside={!isPhone && importLink}
            >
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
                {isPhone && importLink && (
                    <div className="mt-3">{importLink}</div>
                )}
            </PageHeader>

            {view === "lists" ? (
                <LibraryBookLists
                    lists={myLists.lists}
                    loading={myLists.loading}
                    error={myLists.error}
                    onRetry={() => void myLists.refetch()}
                />
            ) : loadError ? (
                <LoadErrorBanner
                    retryAriaLabel="Recharger vos rayons"
                    onRetry={() => {
                        void refetchUserBooks();
                        void refetchCounts();
                    }}
                >
                    Vos rayons n'ont pas pu s'ouvrir. Vos livres n'ont pas
                    bougé, réessayez dans un instant.
                </LoadErrorBanner>
            ) : isEmpty ? (
                <>
                    {importBanner}
                    <EmptyLibrary isImporting={isImporting} />
                </>
            ) : (
                <>
                    {importBanner}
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

                    {isLoadingUserBooks && userBooks.length === 0 ? (
                        <LibraryBooksSkeleton layout={layout} />
                    ) : layout === "shelf" ? (
                        <div className={SHELF_GRID}>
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
                    ) : (
                        <div
                            className={
                                layout === "grid"
                                    ? cn("stagger-in", COVER_GRID)
                                    : cn("stagger-in", LIST_STACK)
                            }
                        >
                            {userBooks.map((userBook: BookCardLibraryProps) => {
                                const Card =
                                    layout === "grid"
                                        ? LibraryGridCard
                                        : LibraryListRow;
                                return (
                                    <Card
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
                                        onFinishedAtChange={changeFinishedAt}
                                        handleDeleteUserBook={
                                            handleDeleteUserBook
                                        }
                                        isDeletingUserBook={
                                            deletingUserBookId === userBook.id
                                        }
                                        readOnly={readOnly}
                                        onAddSession={() =>
                                            openSessionDialog(userBook)
                                        }
                                    />
                                );
                            })}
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
