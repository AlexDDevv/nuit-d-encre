import { LuEyeOff } from "react-icons/lu";
import { ConfirmDialog } from "@/components/UI/ConfirmDialog";
import { TARGET_NOUNS, queueItemName, reasonInSentence } from "@/lib/report";
import { ModerationConfirmProps, PendingDecision } from "@/types/types";

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

const reports = (count: number) =>
    count > 1 ? `Les ${count} signalements ouverts` : "Le signalement ouvert";

/** Question, texte et action de chaque décision. */
function wording({ item, kind, reason, resetUserName }: PendingDecision) {
    const name = queueItemName(item);
    const owner = item.owner?.userName ?? "son auteur";
    const pronoun = TARGET_NOUNS[item.targetType].feminine ? "Elle" : "Il";
    const closed = `${reports(item.reportCount)} ${item.reportCount > 1 ? "seront fermés" : "sera fermé"}.`;
    switch (kind) {
        case "HIDE":
            return {
                title: `Masquer ${name} ?`,
                confirmLabel: "Masquer",
                danger: true,
                text:
                    item.targetType === "PROFILE"
                        ? `Sa bio, son avatar et sa bannière disparaîtront pour les autres lecteurs. Le compte reste ouvert. ${closed}`
                        : `${pronoun} disparaîtra pour tous les lecteurs, sauf pour ${owner}, qui verra le motif « ${reason ? reasonInSentence(reason) : ""} », et pour l'équipe. ${closed}`,
                warning: resetUserName
                    ? `Le pseudo « ${owner} » sera remplacé par « Lecteur-xxxx ». Il ne reviendra pas, même si le masquage est levé.`
                    : undefined,
            };
        case "DISMISS":
            return {
                title: "Classer sans suite ?",
                confirmLabel: "Classer sans suite",
                danger: false,
                text: item.isDeleted
                    ? `Le contenu a été supprimé depuis. ${closed}`
                    : `${capitalize(name)} reste en ligne. Les signaleurs apprendront que leur signalement a été examiné.`,
            };
        case "RESOLVE":
            return {
                title: "Marquer la fiche corrigée ?",
                confirmLabel: "Marquer corrigé",
                danger: false,
                text: `${closed} Les signaleurs seront prévenus que la fiche a été corrigée.`,
            };
        case "UNHIDE":
            return {
                title: "Lever le masquage ?",
                confirmLabel: "Lever le masquage",
                danger: false,
                text: `${capitalize(name)} redevient visible de tous. La notification de masquage de son auteur disparaît.`,
            };
    }
}

/** Confirmation d'une décision de l'équipe ; masquer n'est pas supprimer. */
export default function ModerationConfirm({
    pending,
    busy,
    onCancel,
    onConfirm,
}: ModerationConfirmProps) {
    const words = pending ? wording(pending) : null;
    return (
        <ConfirmDialog
            open={!!pending}
            onCancel={onCancel}
            onConfirm={onConfirm}
            loading={busy}
            title={words?.title ?? ""}
            confirmLabel={words?.confirmLabel}
            tone={words?.danger ? "danger" : "default"}
            confirmIcon={
                pending?.kind === "HIDE" ? (
                    <LuEyeOff size={15} aria-hidden="true" />
                ) : undefined
            }
            warning={words?.warning}
        >
            {words?.text}
        </ConfirmDialog>
    );
}
