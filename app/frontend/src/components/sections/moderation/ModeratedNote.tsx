import { useMutation } from "@apollo/client";
import { LuEyeOff } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import StateNote from "@/components/UI/StateNote";
import { UNHIDE_CONTENT } from "@/graphql/moderation/moderation";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useToast } from "@/hooks/toast/useToast";
import { TARGET_NOUNS, isStaff, reasonInSentence } from "@/lib/report";
import { cn } from "@/lib/utils";
import { ModeratedNoteProps, ReportTargetType } from "@/types/types";

/** Ce qui n'est plus visible, accordé au contenu. */
function hiddenSentence(type: ReportTargetType): string {
    if (type === "PROFILE") {
        return "Votre bio, votre avatar et votre bannière ne sont plus visibles des autres lecteurs. Votre compte reste ouvert.";
    }
    if (type === "READING_NOTE") {
        return "Cette note partagée n'est plus visible des autres lecteurs.";
    }
    const pronoun = TARGET_NOUNS[type].feminine ? "Elle" : "Il";
    return `${pronoun} n'est plus visible des autres lecteurs.`;
}

/**
 * Encart d'un contenu masqué, vu par son auteur (le motif, jamais qui a
 * signalé ni qui a décidé) ou par l'équipe, qui peut lever le masquage. Un
 * tiers ne reçoit jamais le contenu : rien à afficher pour lui.
 */
export default function ModeratedNote({
    targetType,
    targetId,
    reason,
    ownerId,
    className,
}: ModeratedNoteProps) {
    const { user } = useAuthContext();
    const { showToast } = useToast();
    const [unhide, { loading }] = useMutation(UNHIDE_CONTENT, {
        refetchQueries: "active",
    });
    const canUnhide = !!user && isStaff(user) && user.id !== ownerId;

    const lift = async () => {
        try {
            await unhide({ variables: { input: { targetType, targetId } } });
            showToast({ type: "success", title: "Masquage levé" });
        } catch {
            showToast({
                type: "error",
                title: "Levée impossible",
                description:
                    "Ce contenu n'est pas de votre ressort, ou n'est plus masqué.",
            });
        }
    };

    return (
        <div className={cn("flex flex-col gap-2", className)}>
            <StateNote tone="warning" icon={LuEyeOff}>
                Masqué par la modération : {reasonInSentence(reason)}.{" "}
                {hiddenSentence(targetType)}
            </StateNote>
            {canUnhide && (
                <Button
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onClick={lift}
                    loading={loading}
                >
                    Lever le masquage
                </Button>
            )}
        </div>
    );
}
