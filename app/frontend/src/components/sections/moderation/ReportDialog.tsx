import { useMutation } from "@apollo/client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import SheetDialog from "@/components/UI/SheetDialog";
import SheetDialogActions from "@/components/UI/SheetDialogActions";
import Eyebrow from "@/components/UI/Eyebrow";
import Button from "@/components/UI/Button/Button";
import StateNote from "@/components/UI/StateNote";
import TextareaField from "@/components/sections/shared/fields/TextareaField";
import ReasonChoice from "./ReasonChoice";
import { REPORT_CONTENT } from "@/graphql/moderation/moderation";
import { useToast } from "@/hooks/toast/useToast";
import { GRAPHQL_ERROR_CODES, hasGraphQLErrorCode } from "@/lib/graphqlErrors";
import {
    REPORT_DETAILS_MAX_LENGTH,
    canSubmitReport,
    detailsRequired,
    reasonsFor,
    reportTitle,
} from "@/lib/report";
import { ReportDialogProps, ReportFailure, ReportReason } from "@/types/types";

const FAILURES: Record<
    ReportFailure,
    { tone: "info" | "warning"; title: string; text: string }
> = {
    conflict: {
        tone: "info",
        title: "Vous avez déjà signalé ce contenu",
        text: "Votre signalement est en cours d'examen. Vous serez prévenu de la décision de l'équipe.",
    },
    tooMany: {
        tone: "warning",
        title: "Vous avez beaucoup signalé cette heure-ci",
        text: "Au plus 10 signalements par heure. Réessayez un peu plus tard : ce contenu restera signalable.",
    },
    notFound: {
        tone: "info",
        title: "Ce contenu n'est plus disponible",
        text: "Il a été retiré entre-temps. Il n'y a plus rien à signaler.",
    },
};

function failureOf(error: unknown): ReportFailure | null {
    if (hasGraphQLErrorCode(error, GRAPHQL_ERROR_CODES.conflict)) {
        return "conflict";
    }
    if (hasGraphQLErrorCode(error, GRAPHQL_ERROR_CODES.tooManyRequests)) {
        return "tooMany";
    }
    if (hasGraphQLErrorCode(error, GRAPHQL_ERROR_CODES.notFound)) {
        return "notFound";
    }
    return null;
}

/**
 * Signaler un contenu : un motif (ceux qui conviennent au contenu), une
 * précision facultative sauf pour « Autre », puis l'envoi. Feuille du bas sur
 * mobile, modale au-delà.
 */
export default function ReportDialog({
    isOpen,
    onClose,
    target,
}: ReportDialogProps) {
    const { showToast } = useToast();
    const [reason, setReason] = useState<ReportReason | null>(null);
    const [failure, setFailure] = useState<ReportFailure | null>(null);
    const [send, { loading }] = useMutation(REPORT_CONTENT);
    const { register, handleSubmit, formState, watch, reset, trigger } =
        useForm<{ details: string }>({
            mode: "onSubmit",
            defaultValues: { details: "" },
        });
    const details = watch("details");
    const title = reportTitle(target.targetType);

    useEffect(() => {
        if (isOpen) {
            reset({ details: "" });
            setReason(null);
            setFailure(null);
        }
    }, [isOpen, reset]);

    const submit = handleSubmit(async (form) => {
        if (!canSubmitReport(reason, form.details)) return;
        try {
            await send({
                variables: {
                    input: {
                        targetType: target.targetType,
                        targetId: target.targetId,
                        reason,
                        details: form.details.trim() || undefined,
                    },
                },
            });
            showToast({
                type: "normal",
                title: "Merci, l'équipe va examiner ce contenu",
                description: "Vous serez prévenu de sa décision.",
            });
            onClose();
        } catch (error) {
            const known = failureOf(error);
            if (known) {
                setFailure(known);
                return;
            }
            showToast({
                type: "error",
                title: "Signalement impossible",
                description: "Réessayez dans un instant.",
            });
        }
    });

    const required = detailsRequired(reason);
    const shown = failure ? FAILURES[failure] : null;

    return (
        <SheetDialog
            isOpen={isOpen}
            onClose={onClose}
            busy={loading}
            ariaLabel={title}
            header={
                <>
                    <Eyebrow className="mb-1">Signalement</Eyebrow>
                    <h2 className="font-quote text-foreground text-xl">
                        {title}
                    </h2>
                </>
            }
            footer={
                shown ? (
                    <Button variant="outline" fullWidth onClick={onClose}>
                        Fermer
                    </Button>
                ) : (
                    <SheetDialogActions
                        submitLabel="Envoyer le signalement"
                        onSubmit={submit}
                        onCancel={onClose}
                        busy={loading}
                        disabled={!reason}
                    />
                )
            }
        >
            <div className="bg-sunken/60 border-border rounded-lg border px-3.5 py-3">
                <p className="font-title text-xxs tracking-label text-muted-foreground font-bold uppercase">
                    Ce que vous signalez
                </p>
                <p className="font-body text-foreground/90 mt-1 text-sm">
                    {target.summary}
                </p>
            </div>

            {shown ? (
                <StateNote tone={shown.tone} title={shown.title} role="status">
                    {shown.text}
                </StateNote>
            ) : (
                <>
                    <ReasonChoice
                        name="report-reason"
                        legend="Motif"
                        reasons={reasonsFor(target.targetType)}
                        value={reason}
                        disabled={loading}
                        onChange={(value) => {
                            setReason(value);
                            if (formState.isSubmitted) {
                                void trigger("details");
                            }
                        }}
                    />

                    <TextareaField
                        name="details"
                        label={
                            required ? "Précision" : "Précision (facultative)"
                        }
                        required={required}
                        register={register}
                        errors={formState.errors}
                        rules={{
                            validate: (value) => {
                                const text = String(value);
                                if (detailsRequired(reason) && !text.trim()) {
                                    return "Précisez le motif pour envoyer.";
                                }
                                return (
                                    text.length <= REPORT_DETAILS_MAX_LENGTH ||
                                    `La précision ne peut pas dépasser ${REPORT_DETAILS_MAX_LENGTH} caractères`
                                );
                            },
                        }}
                        placeholder="Ce qui pose problème, en une phrase…"
                        rows={3}
                        max={REPORT_DETAILS_MAX_LENGTH}
                        length={details.length}
                    />
                </>
            )}
        </SheetDialog>
    );
}
