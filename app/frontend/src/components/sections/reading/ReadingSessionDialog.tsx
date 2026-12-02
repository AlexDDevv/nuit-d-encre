import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { FaQuoteLeft } from "react-icons/fa6";
import { LuEye, LuLock, LuNotebookPen, LuSparkles } from "react-icons/lu";
import QuoteFormDialog from "@/components/sections/quote/QuoteFormDialog";
import Button from "@/components/UI/Button/Button";
import Banner from "@/components/UI/Banner/Banner";
import SegmentedTabs from "@/components/UI/SegmentedTabs";
import SheetDialog from "@/components/UI/SheetDialog";
import { Switch } from "@/components/UI/Switch/Switch";
import ErrorInput from "@/components/UI/form/ErrorInput";
import { fieldVariants } from "@/components/UI/form/field.styles";
import TextareaField from "@/components/sections/shared/fields/TextareaField";
import SpoilerButton from "@/components/sections/shared/spoiler/SpoilerButton";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useIsBelow } from "@/hooks/responsive/useMediaQuery";
import { useReadingSessionMutations } from "@/hooks/readingSession/useReadingSessionMutations";
import { useReadingSessions } from "@/hooks/readingSession/useReadingSessions";
import { useUserBookMutations } from "@/hooks/userBook/useUserBookMutations";
import { useToast } from "@/hooks/toast/useToast";
import {
    maxPageFor,
    pageError,
    parisDay,
    READING_NOTE_MAX_LENGTH,
    relativeSessionDay,
    sessionFeedback,
    shiftDay,
} from "@/lib/readingSession";
import { cn } from "@/lib/utils";
import { hasGraphQLErrorCode } from "@/lib/graphqlErrors";
import { parseGraphQLError } from "@/utils/graphql-error";
import {
    ReadingSessionDialogProps,
    ReadingSessionFormValues,
    SessionDayChoice,
} from "@/types/types";

const DAY_OPTIONS: { value: SessionDayChoice; label: string }[] = [
    { value: "today", label: "Aujourd'hui" },
    { value: "yesterday", label: "Hier" },
];

function initialValues(
    session: ReadingSessionDialogProps["session"],
    today: string,
): ReadingSessionFormValues {
    if (!session) {
        return {
            page: "",
            day: "today",
            otherDay: today,
            note: "",
            isShared: false,
        };
    }
    const day: SessionDayChoice =
        session.readOn === today
            ? "today"
            : session.readOn === shiftDay(today, -1)
              ? "yesterday"
              : "other";
    return {
        page: String(session.page),
        day,
        otherDay: session.readOn,
        note: session.note ?? "",
        isShared: session.isShared,
    };
}

/**
 * Saisie rapide d'une séance du carnet : page atteinte (pas de +10 / +25),
 * jour (aujourd'hui, hier ou autre date), note facultative avec spoilers et
 * partage. Feuille du bas sur mobile, modale sur desktop. Sert aussi à
 * modifier une séance existante.
 */
export default function ReadingSessionDialog({
    isOpen,
    onClose,
    target,
    session,
}: ReadingSessionDialogProps) {
    const { user } = useAuthContext();
    const { showToast } = useToast();
    const isSheet = useIsBelow("md");
    const { addReadingSession, updateReadingSession, isAdding, isUpdating } =
        useReadingSessionMutations();
    const { updateUserBook, isUpdatingUserBook } = useUserBookMutations();
    const { sessions } = useReadingSessions(
        isOpen && !session ? target.userBookId : undefined,
    );

    const today = parisDay();
    const isEdit = !!session;
    const [noteOpen, setNoteOpen] = useState(!!session?.note);
    // La citation s'ouvre par-dessus la séance : ses saisies sont conservées.
    const [quoteOpen, setQuoteOpen] = useState(false);
    const [serverError, setServerError] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    const { register, handleSubmit, watch, setValue, getValues, formState } =
        useForm<ReadingSessionFormValues>({
            mode: "onChange",
            defaultValues: initialValues(session, today),
        });
    const values = watch();

    const max = maxPageFor(target.pageCount);
    const pageMessage =
        values.page === "" ? null : pageError(values.page, target.pageCount);
    const readOn =
        values.day === "today"
            ? today
            : values.day === "yesterday"
              ? shiftDay(today, -1)
              : values.otherDay;
    const dayInFuture = values.day === "other" && readOn > today;
    const hasNote = values.note.trim().length > 0;
    const libraryPublic = !!user?.isLibraryPublic;
    const shareDisabled = !libraryPublic || !hasNote;
    const shared = values.isShared && !shareDisabled;

    const last = sessions.find((s) => s.readingNumber === target.readingNumber);
    // Nouvelle séance : la page part de la dernière notée, à ajuster (+10, +25).
    const lastPage = last?.page;
    useEffect(() => {
        if (isEdit || lastPage == null || getValues("page") !== "") return;
        setValue("page", String(lastPage), { shouldValidate: true });
    }, [isEdit, lastPage, getValues, setValue]);

    const page = Number(values.page);
    const reachedEnd =
        !pageMessage &&
        target.pageCount > 0 &&
        page === target.pageCount &&
        target.status !== "READ";

    const busy = isAdding || isUpdating || isUpdatingUserBook;
    const blocked =
        busy || values.page === "" || !!pageMessage || dayInFuture || !readOn;

    const bump = (step: number) => {
        const current = Number.isInteger(page) ? page : 0;
        setValue("page", String(Math.min(current + step, max)), {
            shouldValidate: true,
        });
    };

    const save = async (form: ReadingSessionFormValues, markRead: boolean) => {
        if (blocked) return;
        setServerError(false);
        const note = form.note.trim();
        try {
            const saved = isEdit
                ? await updateReadingSession({
                      id: session.id,
                      page,
                      readOn,
                      note: note || null,
                      isShared: shared,
                  })
                : await addReadingSession({
                      userBookId: target.userBookId,
                      page,
                      readOn,
                      ...(note && { note }),
                      isShared: shared,
                  });
            if (markRead) {
                await updateUserBook({ id: target.userBookId, status: "READ" });
            }

            const previous = isEdit ? session.page : (last?.page ?? 0);
            const feedback = sessionFeedback({
                page,
                readOn,
                reward: saved?.reward,
                progressed: page > previous,
                bookTitle: target.title,
            });
            showToast({
                type: feedback.tone === "reward" ? "reward" : "normal",
                title: feedback.title,
                description: feedback.week ? (
                    <span className="flex flex-col gap-2">
                        {feedback.description}
                        <span aria-hidden="true" className="flex gap-1.5">
                            {Array.from({ length: 7 }, (_, i) => (
                                <span
                                    key={i}
                                    className="bg-reward size-1.75 rotate-45 shadow-[0_0_8px_-1px_hsl(43_59%_70%/0.7)]"
                                />
                            ))}
                        </span>
                    </span>
                ) : (
                    feedback.description
                ),
            });
            onClose();
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                isEdit ? "updateReadingSession" : "addReadingSession",
            );
            // Saisie refusée : message précis ; panne : bandeau, saisies gardées.
            if (hasGraphQLErrorCode(error, "BAD_USER_INPUT")) {
                showToast({ type: "error", title, description });
            } else {
                setServerError(true);
            }
        }
    };

    const submitLabel = serverError ? "Réessayer" : "Enregistrer";

    return (
        <>
            <SheetDialog
                isOpen={isOpen && !quoteOpen}
                onClose={onClose}
                busy={busy}
                ariaLabel={isEdit ? "Modifier la séance" : "Noter ma page"}
                header={
                    <>
                        <p className="text-xxs tracking-caps text-gold-muted mb-1 font-mono uppercase">
                            {isEdit ? "Modifier la séance" : "Noter ma page"}
                        </p>
                        <h2 className="font-quote text-foreground truncate text-xl italic">
                            {target.title}
                        </h2>
                        <p className="text-muted-foreground font-body mt-0.5 text-xs">
                            {target.author}
                        </p>
                    </>
                }
                footer={
                    isSheet ? (
                        <Button
                            variant="primary"
                            size="lg"
                            className="h-12 flex-1"
                            disabled={blocked}
                            loading={busy}
                            onClick={handleSubmit((form) => save(form, false))}
                        >
                            {busy ? "Enregistrement…" : submitLabel}
                        </Button>
                    ) : (
                        <>
                            <Button
                                variant="text"
                                size="md"
                                onClick={onClose}
                                disabled={busy}
                            >
                                Annuler
                            </Button>
                            <Button
                                variant="primary"
                                size="lg"
                                className="min-w-45 h-11"
                                disabled={blocked}
                                loading={busy}
                                onClick={handleSubmit((form) =>
                                    save(form, false),
                                )}
                            >
                                {busy ? "Enregistrement…" : submitLabel}
                            </Button>
                        </>
                    )
                }
            >
                {serverError && (
                    <Banner
                        variant="error"
                        title="La chandelle de l'atelier s'est éteinte"
                        className="max-w-none"
                    >
                        Votre page n'a pas été enregistrée. Vos saisies sont
                        conservées : réessayez dans un instant.
                    </Banner>
                )}

                {/* page atteinte */}
                <div className="flex flex-col items-center gap-2.5">
                    <label
                        htmlFor="session-page"
                        className="text-foreground font-body text-sm font-bold"
                    >
                        Page atteinte
                    </label>
                    <div className="flex items-center justify-center gap-3">
                        <input
                            id="session-page"
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="0"
                            disabled={busy}
                            aria-invalid={pageMessage ? "true" : "false"}
                            aria-describedby={
                                pageMessage ? "session-page-error" : undefined
                            }
                            {...register("page", {
                                onChange: (e) =>
                                    setValue(
                                        "page",
                                        e.target.value
                                            .replace(/[^0-9]/g, "")
                                            .slice(0, 5),
                                    ),
                            })}
                            className={cn(
                                fieldVariants({
                                    state: pageMessage ? "error" : "default",
                                }),
                                "w-37 h-18 justify-center px-3 text-center font-mono text-4xl font-medium",
                            )}
                        />
                        {target.pageCount > 0 && (
                            <span className="text-muted-foreground whitespace-nowrap font-mono text-2xl">
                                / {target.pageCount}
                            </span>
                        )}
                    </div>
                    {pageMessage && (
                        <div id="session-page-error" className="text-center">
                            <ErrorInput message={pageMessage} />
                        </div>
                    )}
                    <div className="flex justify-center gap-2">
                        {[10, 25].map((step) => (
                            <Button
                                key={step}
                                variant="secondary"
                                size="sm"
                                className="h-11 min-w-16 font-mono font-medium"
                                disabled={busy}
                                onClick={() => bump(step)}
                            >
                                +{step}
                            </Button>
                        ))}
                    </div>
                    {!isEdit && (
                        <p className="text-muted-foreground font-body text-center text-xs">
                            {last ? (
                                <>
                                    Dernière séance :{" "}
                                    <b className="text-primary/90 font-mono font-medium">
                                        p. {last.page}
                                    </b>
                                    , {relativeSessionDay(last.readOn)}
                                </>
                            ) : (
                                "Première séance : notez la page atteinte."
                            )}
                        </p>
                    )}
                </div>

                {reachedEnd && (
                    <Banner
                        variant="completion"
                        title="Vous avez terminé ?"
                        className="max-w-none"
                        action={{
                            label: "Marquer comme lu",
                            ariaLabel: `Enregistrer la page ${page} et marquer ${target.title} comme lu`,
                            onClick: () =>
                                void handleSubmit((form) => save(form, true))(),
                        }}
                    >
                        Page {page} sur {target.pageCount} : vous êtes au bout
                        du livre.
                    </Banner>
                )}

                {/* jour de lecture */}
                <div className="flex flex-col gap-2">
                    <span
                        id="session-day-label"
                        className="text-foreground font-body text-sm font-bold"
                    >
                        Jour de lecture
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                        <SegmentedTabs
                            ariaLabel="Jour de lecture"
                            options={DAY_OPTIONS.map((option) => ({
                                ...option,
                                disabled: busy,
                            }))}
                            value={values.day}
                            onChange={(day) => setValue("day", day)}
                        />
                        <button
                            type="button"
                            onClick={() => setValue("day", "other")}
                            aria-pressed={values.day === "other"}
                            disabled={busy}
                            className={cn(
                                "font-body focus-visible:ring-ring inline-flex min-h-11 cursor-pointer items-center rounded-sm text-sm font-medium underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2",
                                values.day === "other"
                                    ? "text-primary underline"
                                    : "text-primary/85",
                            )}
                        >
                            Autre date…
                        </button>
                    </div>
                    {values.day === "other" && (
                        <div className="flex flex-col gap-1.5">
                            <label htmlFor="session-day" className="sr-only">
                                Date de lecture
                            </label>
                            <input
                                id="session-day"
                                type="date"
                                max={today}
                                disabled={busy}
                                aria-invalid={dayInFuture ? "true" : "false"}
                                {...register("otherDay")}
                                className={cn(
                                    fieldVariants({
                                        state: dayInFuture
                                            ? "error"
                                            : "default",
                                    }),
                                    "h-11 font-mono [color-scheme:dark]",
                                )}
                            />
                            {dayInFuture && (
                                <ErrorInput message="La date ne peut pas être dans le futur." />
                            )}
                        </div>
                    )}
                    <p className="text-muted-foreground font-body flex items-start gap-1.5 text-xs">
                        <LuSparkles
                            size={13}
                            aria-hidden="true"
                            className="text-gold-muted mt-px shrink-0"
                        />
                        Seules les lectures d'aujourd'hui ou d'hier rapportent
                        de l'XP.
                    </p>
                </div>

                {/* note */}
                {noteOpen ? (
                    <div className="flex flex-col gap-1">
                        <TextareaField
                            name="note"
                            label="Note (facultative)"
                            register={register}
                            errors={formState.errors}
                            rules={{
                                maxLength: {
                                    value: READING_NOTE_MAX_LENGTH,
                                    message: `La note ne peut pas dépasser ${READING_NOTE_MAX_LENGTH} caractères`,
                                },
                            }}
                            placeholder="Ce que vous venez de lire, ce qui vous reste…"
                            rows={4}
                            max={READING_NOTE_MAX_LENGTH}
                            length={values.note.length}
                            textareaRef={textareaRef}
                        />
                        <div className="self-start">
                            <SpoilerButton textareaRef={textareaRef} />
                        </div>
                    </div>
                ) : (
                    <Button
                        variant="text"
                        size="sm"
                        className="-ml-2.5 h-11 self-start px-2.5"
                        leftIcon={<LuNotebookPen aria-hidden="true" />}
                        disabled={busy}
                        onClick={() => {
                            setNoteOpen(true);
                            setTimeout(() => textareaRef.current?.focus(), 0);
                        }}
                    >
                        Ajouter une note
                    </Button>
                )}

                {/* citation relevée pendant la séance */}
                <Button
                    variant="text"
                    size="sm"
                    className="-ml-2.5 -mt-2 h-11 self-start px-2.5"
                    leftIcon={<FaQuoteLeft aria-hidden="true" />}
                    disabled={busy}
                    onClick={() => setQuoteOpen(true)}
                >
                    Ajouter une citation
                </Button>
                {/* partage */}
                <div className="border-border bg-sunken/60 flex flex-col gap-2 rounded-lg border px-3.5 py-3">
                    <div className="flex min-h-11 items-center justify-between gap-3">
                        <span
                            id="session-share-label"
                            className={cn(
                                "font-body text-sm font-bold",
                                shareDisabled
                                    ? "text-primary/60"
                                    : "text-foreground",
                            )}
                        >
                            Partager cette note
                        </span>
                        <Switch
                            checked={shared}
                            disabled={shareDisabled || busy}
                            aria-labelledby="session-share-label"
                            onCheckedChange={(checked) =>
                                setValue("isShared", checked)
                            }
                        />
                    </div>
                    {(!libraryPublic || hasNote || noteOpen) && (
                        <p className="text-muted-foreground font-body flex gap-2 text-xs leading-normal">
                            {!libraryPublic ? (
                                <>
                                    <LuLock
                                        size={13}
                                        aria-hidden="true"
                                        className="text-gold-muted mt-0.5 shrink-0"
                                    />
                                    <span>
                                        Votre bibliothèque est privée : vos
                                        notes restent visibles de vous seul.{" "}
                                        <Link
                                            to="/profil"
                                            className="text-primary font-medium underline-offset-4 hover:underline"
                                        >
                                            Réglages de confidentialité
                                        </Link>
                                    </span>
                                </>
                            ) : hasNote ? (
                                <>
                                    <LuEye
                                        size={13}
                                        aria-hidden="true"
                                        className="text-gold-muted mt-0.5 shrink-0"
                                    />
                                    <span>
                                        Visible dans votre carnet par les
                                        lecteurs qui consultent votre
                                        bibliothèque. Le fil n'annonce que le
                                        partage, jamais le texte.
                                    </span>
                                </>
                            ) : (
                                <>
                                    <LuNotebookPen
                                        size={13}
                                        aria-hidden="true"
                                        className="text-gold-muted mt-0.5 shrink-0"
                                    />
                                    <span>
                                        Écrivez une note pour pouvoir la
                                        partager.
                                    </span>
                                </>
                            )}
                        </p>
                    )}
                </div>
            </SheetDialog>
            <QuoteFormDialog
                isOpen={isOpen && quoteOpen}
                onClose={() => setQuoteOpen(false)}
                book={{
                    id: target.bookId,
                    title: target.title,
                    pageCount: target.pageCount,
                }}
                initialPage={Number(values.page) || null}
            />
        </>
    );
}
