import { useState } from "react";
import { LuBookmark, LuNotebookPen } from "react-icons/lu";
import Banner from "@/components/UI/Banner/Banner";
import Button from "@/components/UI/Button/Button";
import EmptyStateCard from "@/components/UI/EmptyStateCard";
import BlockHeading from "@/components/sections/shared/BlockHeading";
import SectionHairline from "@/components/sections/shared/SectionHairline";
import { ConfirmDialog } from "@/components/sections/admin/ui/ConfirmDialog";
import { useReadingSessions } from "@/hooks/readingSession/useReadingSessions";
import { useReadingSessionMutations } from "@/hooks/readingSession/useReadingSessionMutations";
import { useToast } from "@/hooks/toast/useToast";
import { formatSessionDay } from "@/lib/readingSession";
import { parseGraphQLError } from "@/utils/graphql-error";
import ReadingHead from "./ReadingHead";
import ReadingJournal from "./ReadingJournal";
import ReadingJournalSkeleton from "@/components/UI/skeleton/ReadingJournalSkeleton";
import ReadingSessionDialog from "./ReadingSessionDialog";
import MyQuotes from "@/components/sections/quote/MyQuotes";
import { MyReadingBlockProps, ReadingSession } from "@/types/types";

/**
 * « Ma lecture » sur la fiche livre : en-tête de la lecture en cours et
 * journal des séances, avec saisie, modification et suppression.
 */
export default function MyReadingBlock({
    userBook,
    bookId,
    title,
    author,
    pageCount,
}: MyReadingBlockProps) {
    const { showToast } = useToast();
    const { sessions, loading, error, refetch } = useReadingSessions(
        userBook.id,
    );
    const { deleteReadingSession, isDeleting } = useReadingSessionMutations();
    // Clé remontée à chaque ouverture : le formulaire repart de zéro.
    const [dialog, setDialog] = useState<{
        key: number;
        open: boolean;
        session: ReadingSession | null;
    }>({ key: 0, open: false, session: null });
    const [pendingDelete, setPendingDelete] = useState<ReadingSession | null>(
        null,
    );

    const openDialog = (session: ReadingSession | null = null) =>
        setDialog((d) => ({ key: d.key + 1, open: true, session }));

    const confirmDelete = async () => {
        if (!pendingDelete) return;
        try {
            await deleteReadingSession(pendingDelete.id);
            setPendingDelete(null);
        } catch (err) {
            const { title: t, description } = parseGraphQLError(
                err,
                "deleteReadingSession",
            );
            showToast({ type: "error", title: t, description });
        }
    };

    const isEmpty = !loading && !error && sessions.length === 0;

    return (
        <section className="flex flex-col gap-7">
            <BlockHeading
                icon={LuNotebookPen}
                eyebrow="VOTRE CARNET"
                title="Ma lecture"
            />

            <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-8">
                <ReadingHead
                    status={userBook.status}
                    readingNumber={userBook.readingNumber}
                    page={userBook.currentPage}
                    pageCount={pageCount}
                    startedAt={userBook.startedAt}
                    finishedAt={userBook.finishedAt}
                    onAddSession={isEmpty ? undefined : () => openDialog()}
                />

                <div className="flex flex-col gap-3">
                    {isEmpty ? (
                        <EmptyStateCard
                            align="center"
                            icon={
                                <LuBookmark
                                    size={20}
                                    className="text-primary"
                                    aria-hidden="true"
                                />
                            }
                            title="Votre carnet attend sa première page"
                            description={
                                <span className="flex flex-col items-center gap-4">
                                    Notez où vous en êtes : la page atteinte, le
                                    jour, et si vous le voulez quelques mots sur
                                    votre lecture.
                                    <Button
                                        variant="primary"
                                        size="lg"
                                        className="h-12 gap-2.5"
                                        leftIcon={
                                            <LuBookmark aria-hidden="true" />
                                        }
                                        onClick={() => openDialog()}
                                    >
                                        Noter ma première page
                                    </Button>
                                </span>
                            }
                        />
                    ) : (
                        <>
                            <SectionHairline label="Journal de lecture" />
                            {loading ? (
                                <ReadingJournalSkeleton />
                            ) : error ? (
                                <Banner
                                    variant="error"
                                    title="Le carnet ne s'est pas ouvert"
                                    className="max-w-none"
                                    action={{
                                        label: "Réessayer",
                                        ariaLabel:
                                            "Recharger le journal de lecture",
                                        onClick: () => void refetch(),
                                    }}
                                >
                                    Vos séances n'ont pas pu être chargées.
                                    Réessayez dans un instant.
                                </Banner>
                            ) : (
                                <ReadingJournal
                                    sessions={sessions}
                                    currentReading={userBook.readingNumber}
                                    finishedAt={userBook.finishedAt}
                                    onEdit={openDialog}
                                    onDelete={setPendingDelete}
                                />
                            )}
                        </>
                    )}
                </div>
            </div>

            <MyQuotes book={{ id: bookId, title, pageCount }} />

            <ReadingSessionDialog
                key={dialog.key}
                isOpen={dialog.open}
                onClose={() => setDialog((d) => ({ ...d, open: false }))}
                session={dialog.session}
                target={{
                    userBookId: userBook.id,
                    bookId,
                    status: userBook.status,
                    readingNumber: userBook.readingNumber ?? 1,
                    title,
                    author,
                    pageCount,
                }}
            />

            <ConfirmDialog
                open={!!pendingDelete}
                onCancel={() => setPendingDelete(null)}
                onConfirm={confirmDelete}
                loading={isDeleting}
                title="Supprimer cette séance ?"
                confirmLabel="Supprimer la séance"
            >
                {pendingDelete && (
                    <>
                        La séance du {formatSessionDay(pendingDelete.readOn)}{" "}
                        (page {pendingDelete.page})
                        {pendingDelete.note && " et sa note"} sera retirée de
                        votre carnet. L'XP déjà gagnée est conservée.
                    </>
                )}
            </ConfirmDialog>
        </section>
    );
}
