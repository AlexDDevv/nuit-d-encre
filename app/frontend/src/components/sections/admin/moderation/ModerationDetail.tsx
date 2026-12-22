import { countOf } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { LuExternalLink, LuEyeOff, LuUserX } from "react-icons/lu";
import Modal from "@/components/UI/Modal";
import Button from "@/components/UI/Button/Button";
import { dialogActions } from "@/components/UI/dialogActions";
import Pill from "@/components/UI/Pill";
import StateNote from "@/components/UI/StateNote";
import ReaderAvatar from "@/components/UI/ReaderAvatar/ReaderAvatar";
import SwitchRow from "@/components/sections/shared/fields/SwitchRow";
import ReasonChoice from "@/components/sections/moderation/ReasonChoice";
import { formatRelativeDate } from "@/lib/profileActivity";
import {
    CATALOG_TYPES,
    REPORT_REASON_LABELS,
    TARGET_TYPE_LABELS,
    contextHref,
    editHref,
    queueItemName,
    reasonInSentence,
    reasonsFor,
} from "@/lib/report";
import {
    ModerationDetailProps,
    ModerationDetailSectionProps,
    ModerationItemProps,
    ReportReason,
} from "@/types/types";
import { moderationStatusLabel, notYours } from "./moderationStatus";

/** Précisions montrées d'emblée ; les autres derrière « Voir les N précisions ». */
const DETAILS_PREVIEW = 3;

function Section({ title, children }: ModerationDetailSectionProps) {
    return (
        <section className="border-hairline flex flex-col gap-2 border-t pt-4">
            <h3 className="font-title text-xxs tracking-label text-muted-foreground font-bold uppercase">
                {title}
            </h3>
            {children}
        </section>
    );
}

/** Le contenu signalé, en entier : l'équipe doit pouvoir le lire pour juger. */
function Content({ item }: ModerationItemProps) {
    const href = contextHref(item);
    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
                <Pill tone="muted">{TARGET_TYPE_LABELS[item.targetType]}</Pill>
                <Pill tone={item.status === "OPEN" ? "gold" : "deep"}>
                    {moderationStatusLabel(item)}
                </Pill>
                {item.hasSpoiler && <Pill tone="warning">Spoiler lisible</Pill>}
            </div>
            {item.isDeleted ? (
                <p className="text-muted-foreground font-quote italic">
                    Contenu supprimé depuis le signalement.
                </p>
            ) : (
                item.content && (
                    <p className="bg-sunken/60 border-border text-foreground/90 font-quote max-h-60 overflow-y-auto whitespace-pre-wrap rounded-lg border px-4 py-3 text-base">
                        {item.content}
                    </p>
                )
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-body flex items-center gap-2.5 text-sm">
                    {item.owner ? (
                        <ReaderAvatar
                            userName={item.owner.userName}
                            avatar={item.owner.avatar}
                            tone="tinted"
                            className="size-8 text-xs"
                        />
                    ) : (
                        <LuUserX aria-hidden="true" className="size-5" />
                    )}
                    <span>
                        {item.owner?.userName ?? "Compte supprimé"}
                        {item.book && item.targetType !== "BOOK" && (
                            <span className="text-muted-foreground">
                                {" "}
                                · sur {item.book.title}
                            </span>
                        )}
                    </span>
                </span>
                {href && (
                    <Button
                        variant="text"
                        size="xs"
                        to={href}
                        rightIcon={<LuExternalLink aria-hidden="true" />}
                    >
                        Voir en contexte
                    </Button>
                )}
            </div>
        </div>
    );
}

/**
 * Détail d'un contenu signalé : le contenu entier, la répartition des motifs,
 * les précisions, les signaleurs (admin seulement), puis la décision.
 */
export default function ModerationDetail({
    item,
    onClose,
    onDecide,
}: ModerationDetailProps) {
    const [reason, setReason] = useState<ReportReason | null>(null);
    const [resetUserName, setResetUserName] = useState(false);
    const [allDetails, setAllDetails] = useState(false);

    useEffect(() => {
        setReason(item?.reasons[0]?.reason ?? null);
        setResetUserName(false);
        setAllDetails(false);
    }, [item]);

    if (!item) return null;

    const isCatalog = CATALOG_TYPES.includes(item.targetType);
    const counts = Object.fromEntries(
        item.reasons.map((r) => [r.reason, r.count]),
    );
    const details = allDetails
        ? item.details
        : item.details.slice(0, DETAILS_PREVIEW);
    const decide = (kind: "HIDE" | "DISMISS" | "RESOLVE" | "UNHIDE") =>
        onDecide({ item, kind, reason, resetUserName });
    const name = queueItemName(item);
    const edit = editHref(item);
    const canHide = item.status === "OPEN" && !isCatalog && !item.isDeleted;

    return (
        <Modal
            isOpen
            onClose={onClose}
            title={name[0].toUpperCase() + name.slice(1)}
            size="lg"
        >
            <div className="flex flex-col gap-4">
                <Content item={item} />

                <Section
                    title={`Motifs · ${countOf(item.reportCount, "signalement", "signalements")}`}
                >
                    <ul className="flex flex-col gap-1">
                        {item.reasons.map((r) => (
                            <li
                                key={r.reason}
                                className="font-body flex justify-between text-sm"
                            >
                                <span>{REPORT_REASON_LABELS[r.reason]}</span>
                                <span className="text-muted-foreground font-mono">
                                    {r.count}
                                </span>
                            </li>
                        ))}
                    </ul>
                    <p className="text-muted-foreground font-body text-xs">
                        Premier signalement{" "}
                        {formatRelativeDate(item.firstReportedAt)}
                        {" · "}dernier {formatRelativeDate(item.lastReportedAt)}
                    </p>
                </Section>

                {item.details.length > 0 && (
                    <Section
                        title={`Précisions des signaleurs${item.details.length > DETAILS_PREVIEW ? ` · ${details.length} sur ${item.details.length}` : ""}`}
                    >
                        <ul className="flex flex-col gap-2">
                            {details.map((text, i) => (
                                <li
                                    key={i}
                                    className="text-foreground/85 font-quote border-primary/30 border-l-2 pl-3 italic"
                                >
                                    {text}
                                </li>
                            ))}
                        </ul>
                        {!allDetails &&
                            item.details.length > DETAILS_PREVIEW && (
                                <Button
                                    variant="text"
                                    size="xs"
                                    className="self-start"
                                    onClick={() => setAllDetails(true)}
                                >
                                    Voir les {item.details.length} précisions
                                </Button>
                            )}
                    </Section>
                )}

                {item.reporters && (
                    <Section title="Signaleurs · visibles de l'admin seule">
                        <ul className="flex flex-col gap-1">
                            {item.reporters.map((r, i) => (
                                <li
                                    key={`${r.user?.id ?? "effacé"}-${i}`}
                                    className="font-body flex justify-between text-sm"
                                >
                                    <span>
                                        {r.user?.userName ?? "Compte supprimé"}
                                    </span>
                                    <span className="text-muted-foreground text-xs">
                                        {formatRelativeDate(r.reportedAt)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </Section>
                )}

                {item.moderatedAt && item.moderationReason && (
                    <StateNote tone="warning" icon={LuEyeOff}>
                        Masqué {formatRelativeDate(item.moderatedAt)} :{" "}
                        {reasonInSentence(item.moderationReason)}.
                    </StateNote>
                )}

                {!item.canModerate ? (
                    <StateNote tone="info">{notYours(item)}</StateNote>
                ) : (
                    <Section title="Décision">
                        {canHide && (
                            <ReasonChoice
                                name="moderation-reason"
                                legend="Motif du masquage proposé : le plus fréquent"
                                reasons={reasonsFor(item.targetType)}
                                value={reason}
                                onChange={setReason}
                                counts={counts}
                            />
                        )}
                        {canHide && item.targetType === "PROFILE" && (
                            <SwitchRow
                                id="moderation-reset-name"
                                label="Réinitialiser aussi le pseudo"
                                description={`« ${item.owner?.userName ?? ""} » deviendra « Lecteur-xxxx ». Irréversible : le pseudo ne reviendra pas, même si le masquage est levé.`}
                                icon={LuUserX}
                                checked={resetUserName}
                                onCheckedChange={setResetUserName}
                            />
                        )}
                        {item.status === "OPEN" && isCatalog && (
                            <p className="text-muted-foreground font-body text-sm">
                                Corrigez la fiche avec le formulaire habituel,
                                puis fermez les signalements : les lecteurs
                                apprennent que la fiche a été corrigée. Une
                                fiche ne se masque jamais.
                            </p>
                        )}
                        <div className={cn(dialogActions, "mt-2")}>
                            {item.status === "OPEN" && (
                                <Button
                                    variant="secondary"
                                    onClick={() => decide("DISMISS")}
                                >
                                    Classer sans suite
                                </Button>
                            )}
                            {item.status === "OPEN" && isCatalog && edit && (
                                <Button variant="outline" to={edit}>
                                    Modifier la fiche
                                </Button>
                            )}
                            {item.status === "OPEN" &&
                                isCatalog &&
                                !item.isDeleted && (
                                    <Button
                                        variant="primary"
                                        onClick={() => decide("RESOLVE")}
                                    >
                                        Marquer corrigé
                                    </Button>
                                )}
                            {canHide && (
                                <Button
                                    variant="destructive"
                                    leftIcon={<LuEyeOff aria-hidden="true" />}
                                    disabled={!reason}
                                    onClick={() => decide("HIDE")}
                                >
                                    Masquer
                                </Button>
                            )}
                            {item.status !== "OPEN" && item.moderatedAt && (
                                <Button
                                    variant="outline"
                                    onClick={() => decide("UNHIDE")}
                                >
                                    Lever le masquage
                                </Button>
                            )}
                        </div>
                    </Section>
                )}
            </div>
        </Modal>
    );
}
