import { countOf } from "@/lib/format";
import { LuFlag } from "react-icons/lu";
import Button from "@/components/UI/Button/Button";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import DashBlock from "@/components/sections/admin/dashboard/DashBlock";
import { SkeletonRows } from "@/components/sections/admin/ui/feedback";
import { useModerationSummary } from "@/hooks/moderation/useModeration";
import { formatRelativeDate } from "@/lib/profileActivity";
import { TARGET_NOUNS } from "@/lib/report";
import { ModerationDashBlockProps } from "@/types/types";

/**
 * Compteur du tableau de bord : contenus qui attendent une décision, par
 * type, et l'attente la plus longue. Une charge de travail, pas une
 * récompense : aucun or sur le chiffre.
 */
export default function ModerationDashBlock({
    onOpenQueue,
}: ModerationDashBlockProps) {
    const { summary, loading, error, refetch } = useModerationSummary();

    return (
        <DashBlock icon={LuFlag} title="Signalements à traiter">
            {error ? (
                <div className="p-4">
                    <LoadErrorBanner
                        title="Compteur indisponible"
                        onRetry={() => void refetch()}
                        retryAriaLabel="Recharger le compteur des signalements"
                    >
                        La file n'a pas pu être interrogée.
                    </LoadErrorBanner>
                </div>
            ) : loading || !summary ? (
                <SkeletonRows rows={2} cols={3} />
            ) : (
                <div className="flex flex-wrap items-end justify-between gap-4 px-5 py-4">
                    {summary.open === 0 ? (
                        <p className="font-body text-muted-foreground text-sm">
                            Rien à traiter. Les nouveaux signalements
                            apparaîtront ici.
                        </p>
                    ) : (
                        <div className="flex flex-col gap-1.5">
                            <p className="font-body text-foreground text-sm">
                                <span className="font-title text-2xl">
                                    {summary.open}
                                </span>{" "}
                                {summary.open > 1
                                    ? "contenus attendent une décision"
                                    : "contenu attend une décision"}
                            </p>
                            <p className="text-muted-foreground font-body text-xs">
                                {summary.openByType
                                    .map(({ count, targetType }) => {
                                        const { label } =
                                            TARGET_NOUNS[targetType];
                                        return countOf(
                                            count,
                                            label,
                                            `${label}s`,
                                        );
                                    })
                                    .join(" · ")}
                            </p>
                            {summary.oldestOpenAt && (
                                <p className="text-muted-foreground font-body text-xs">
                                    Le plus ancien attend depuis{" "}
                                    {formatRelativeDate(
                                        summary.oldestOpenAt,
                                    ).replace(/^il y a /, "")}
                                </p>
                            )}
                        </div>
                    )}
                    <Button variant="outline" size="sm" onClick={onOpenQueue}>
                        Ouvrir la file
                    </Button>
                </div>
            )}
        </DashBlock>
    );
}
