import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { LuEyeOff, LuLock } from "react-icons/lu";
import SheetDialog from "@/components/UI/SheetDialog";
import Button from "@/components/UI/Button/Button";
import ErrorInput from "@/components/UI/form/ErrorInput";
import { Switch } from "@/components/UI/Switch/Switch";
import { fieldVariants } from "@/components/UI/form/field.styles";
import TextareaField from "@/components/sections/shared/fields/TextareaField";
import { useIsBelow } from "@/hooks/responsive/useMediaQuery";
import { useToast } from "@/hooks/toast/useToast";
import { useQuoteMutations } from "@/hooks/quote/useQuoteMutations";
import { QUOTE_MAX_LENGTH, quotePageRule } from "@/lib/quote";
import { cn } from "@/lib/utils";
import { parseGraphQLError } from "@/utils/graphql-error";
import { QuoteFormDialogProps, QuoteFormValues } from "@/types/types";

function defaults(
    quote: QuoteFormDialogProps["quote"],
    initialPage: QuoteFormDialogProps["initialPage"],
): QuoteFormValues {
    return {
        text: quote?.text ?? "",
        page: String(quote?.page ?? initialPage ?? ""),
        isPrivate: quote?.isPrivate ?? false,
        hasSpoiler: quote?.hasSpoiler ?? false,
    };
}

/** Relever ou modifier une citation : feuille du bas sur mobile, modale au-delà. */
export default function QuoteFormDialog({
    isOpen,
    onClose,
    book,
    initialPage,
    quote,
}: QuoteFormDialogProps) {
    const isEdit = !!quote;
    const isSheet = useIsBelow("md");
    const { showToast } = useToast();
    const { addQuote, updateQuote, isAdding, isUpdating } = useQuoteMutations();
    const busy = isAdding || isUpdating;

    const { register, handleSubmit, formState, watch, setValue, reset } =
        useForm<QuoteFormValues>({
            mode: "onTouched",
            defaultValues: defaults(quote, initialPage),
        });
    const values = watch();

    useEffect(() => {
        if (isOpen) reset(defaults(quote, initialPage));
    }, [isOpen, quote, initialPage, reset]);

    const save = async (form: QuoteFormValues) => {
        const input = {
            text: form.text.trim(),
            page: form.page.trim() === "" ? null : Number(form.page),
            isPrivate: form.isPrivate,
            hasSpoiler: form.hasSpoiler,
        };
        try {
            if (quote) {
                await updateQuote(quote.id, input);
                showToast({ type: "success", title: "Citation modifiée" });
            } else {
                const saved = await addQuote({ bookId: book.id, ...input });
                const xp = saved?.xpGained ?? 0;
                showToast(
                    xp > 0
                        ? {
                              type: "reward",
                              title: `+${xp} XP`,
                              description: `Première citation relevée dans ${book.title}.`,
                          }
                        : {
                              type: "success",
                              title: "Citation relevée",
                              description: form.isPrivate
                                  ? "Elle reste visible de vous seul."
                                  : undefined,
                          },
                );
            }
            onClose();
        } catch (error) {
            const { title, description } = parseGraphQLError(
                error,
                "saveQuote",
            );
            showToast({ type: "error", title, description });
        }
    };

    const pageError = formState.errors.page?.message;
    const submit = handleSubmit(save);
    const submitLabel = busy ? "Enregistrement…" : "Enregistrer";

    return (
        <SheetDialog
            isOpen={isOpen}
            onClose={onClose}
            busy={busy}
            ariaLabel={isEdit ? "Modifier la citation" : "Relever une citation"}
            header={
                <>
                    <p className="text-xxs tracking-caps text-gold-muted mb-1 font-mono uppercase">
                        {isEdit
                            ? "Modifier la citation"
                            : "Relever une citation"}
                    </p>
                    <h2 className="font-quote text-foreground truncate text-xl italic">
                        {book.title}
                    </h2>
                </>
            }
            footer={
                isSheet ? (
                    <Button
                        variant="primary"
                        size="lg"
                        className="h-12 flex-1"
                        loading={busy}
                        disabled={busy}
                        onClick={submit}
                    >
                        {submitLabel}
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
                            loading={busy}
                            disabled={busy}
                            onClick={submit}
                        >
                            {submitLabel}
                        </Button>
                    </>
                )
            }
        >
            <TextareaField
                name="text"
                label="Le passage"
                register={register}
                errors={formState.errors}
                required
                rules={{
                    // Mesuré sans les espaces de début et de fin, retirés à
                    // l'envoi (borne identique côté back).
                    validate: (value) => {
                        const length = String(value).trim().length;
                        if (length === 0) return "Recopiez le passage à citer";
                        return (
                            length <= QUOTE_MAX_LENGTH ||
                            `La citation ne peut pas dépasser ${QUOTE_MAX_LENGTH} caractères`
                        );
                    },
                }}
                placeholder="Recopiez le passage tel qu'il est écrit…"
                rows={5}
                max={QUOTE_MAX_LENGTH}
                length={values.text.trim().length}
            />

            <div className="flex flex-col gap-1.5">
                <label
                    htmlFor="quote-page"
                    className="text-foreground font-body text-sm font-bold"
                >
                    Page (facultative)
                </label>
                <div className="flex items-center gap-3">
                    <input
                        id="quote-page"
                        inputMode="numeric"
                        autoComplete="off"
                        disabled={busy}
                        aria-invalid={pageError ? "true" : "false"}
                        aria-describedby={
                            pageError ? "quote-page-error" : undefined
                        }
                        {...register("page", {
                            validate: quotePageRule(book.pageCount),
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
                                state: pageError ? "error" : "default",
                            }),
                            "h-11 w-28 font-mono",
                        )}
                    />
                    {book.pageCount > 0 && (
                        <span className="text-muted-foreground font-mono text-sm">
                            / {book.pageCount}
                        </span>
                    )}
                </div>
                {pageError && (
                    <div id="quote-page-error">
                        <ErrorInput message={pageError} />
                    </div>
                )}
            </div>

            <div className="border-border bg-sunken/60 divide-border flex flex-col divide-y rounded-lg border px-3.5">
                <div className="flex min-h-14 items-center justify-between gap-3 py-2">
                    <span className="flex flex-col">
                        <span
                            id="quote-private-label"
                            className="text-foreground font-body inline-flex items-center gap-2 text-sm font-bold"
                        >
                            <LuLock
                                size={13}
                                aria-hidden="true"
                                className="text-gold-muted"
                            />
                            Pour moi seul
                        </span>
                        <span className="text-muted-foreground font-body text-xs">
                            Hors de la fiche du livre et du fil.
                        </span>
                    </span>
                    <Switch
                        checked={values.isPrivate}
                        disabled={busy}
                        aria-labelledby="quote-private-label"
                        onCheckedChange={(checked) =>
                            setValue("isPrivate", checked)
                        }
                    />
                </div>
                <div className="flex min-h-14 items-center justify-between gap-3 py-2">
                    <span className="flex flex-col">
                        <span
                            id="quote-spoiler-label"
                            className="text-foreground font-body inline-flex items-center gap-2 text-sm font-bold"
                        >
                            <LuEyeOff
                                size={13}
                                aria-hidden="true"
                                className="text-gold-muted"
                            />
                            Contient un spoiler
                        </span>
                        <span className="text-muted-foreground font-body text-xs">
                            La citation reste floutée jusqu'au clic.
                        </span>
                    </span>
                    <Switch
                        checked={values.hasSpoiler}
                        disabled={busy}
                        aria-labelledby="quote-spoiler-label"
                        onCheckedChange={(checked) =>
                            setValue("hasSpoiler", checked)
                        }
                    />
                </div>
            </div>
        </SheetDialog>
    );
}
