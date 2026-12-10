import { LuEyeOff } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import { Tooltip } from "@/components/UI/Tooltip/Tooltip";
import { CATALOG_TYPES, editHref, queueItemName } from "@/lib/report";
import { ModerationRowActionsProps, PendingDecision } from "@/types/types";
import { notYours } from "./moderationStatus";

/**
 * Actions d'une ligne de la file, nommées pour les lecteurs d'écran
 * (« Masquer la critique de Nora »). Chaque décision passe ensuite par une
 * confirmation.
 */
export default function ModerationRowActions({
    item,
    onOpen,
    onDecide,
}: ModerationRowActionsProps) {
    const name = queueItemName(item);
    const decide = (kind: PendingDecision["kind"]) =>
        onDecide({
            item,
            kind,
            reason: item.reasons[0]?.reason ?? null,
            resetUserName: false,
        });
    const isCatalog = CATALOG_TYPES.includes(item.targetType);
    const edit = editHref(item);

    return (
        <>
            <Button
                variant="text"
                size="xs"
                ariaLabel={`Examiner ${name}`}
                onClick={() => onOpen(item)}
            >
                Examiner
            </Button>
            {!item.canModerate ? (
                <Tooltip content={notYours(item)}>
                    <Button variant="text" size="xs" aria-disabled="true">
                        Aucune action possible
                    </Button>
                </Tooltip>
            ) : item.status === "OPEN" ? (
                <>
                    {isCatalog && edit && (
                        <Button
                            variant="outline"
                            size="xs"
                            to={edit}
                            ariaLabel={`Modifier ${name}`}
                        >
                            Modifier
                        </Button>
                    )}
                    {isCatalog && !item.isDeleted && (
                        <Button
                            variant="outline"
                            size="xs"
                            ariaLabel={`Marquer corrigée ${name}`}
                            onClick={() => decide("RESOLVE")}
                        >
                            Marquer corrigé
                        </Button>
                    )}
                    {!isCatalog && !item.isDeleted && (
                        <Button
                            variant="destructiveGhost"
                            size="xs"
                            leftIcon={<LuEyeOff aria-hidden="true" />}
                            ariaLabel={`Masquer ${name}`}
                            onClick={() => decide("HIDE")}
                        >
                            Masquer
                        </Button>
                    )}
                    <Button
                        variant="secondary"
                        size="xs"
                        ariaLabel={`Classer sans suite ${name}`}
                        onClick={() => decide("DISMISS")}
                    >
                        Classer
                    </Button>
                </>
            ) : (
                item.moderatedAt && (
                    <Button
                        variant="outline"
                        size="xs"
                        ariaLabel={`Lever le masquage de ${name}`}
                        onClick={() => decide("UNHIDE")}
                    >
                        Lever le masquage
                    </Button>
                )
            )}
        </>
    );
}
