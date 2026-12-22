import Card from "@/components/UI/Card";
import { LuCirclePause } from "react-icons/lu";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import Button from "@/components/UI/Button";
import ProgressGauge from "@/components/UI/ProgressGauge";
import StateNote from "@/components/UI/StateNote";
import { formatNumber, pluralOf } from "@/lib/format";
import { IMPORT_SEARCH_MAX_DAYS, launchedLabel } from "@/lib/libraryImport";
import { ImportTrackingProps } from "@/types/types";
import ImportFigures from "./ImportFigures";

/** Import en cours : avancement, et de quoi quitter la page l'esprit libre. */
export default function ImportTracking({
    libraryImport: { progress, createdAt, isPaused },
    justLaunched,
    hasError,
    onRetry,
}: ImportTrackingProps) {
    const { total, pending } = progress;
    const done = total - pending;
    const doneLabel = pluralOf(done, "livre traité", "livres traités");
    const ofTotal = `sur ${formatNumber(total)}`;

    return (
        <div className="max-w-190 flex w-full flex-col gap-6">
            {hasError && (
                <LoadErrorBanner
                    title="L'avancement ne nous parvient plus"
                    onRetry={onRetry}
                    retryAriaLabel="Recharger l'avancement"
                >
                    Votre import, lui, continue. Les chiffres ci-dessous datent
                    de la dernière réponse reçue.
                </LoadErrorBanner>
            )}
            {isPaused && !hasError && (
                <StateNote
                    tone="info"
                    icon={LuCirclePause}
                    title="La recherche fait une pause"
                >
                    Un catalogue tarde sans doute à répondre. Vous n'avez rien à
                    faire : la recherche reprendra d'elle-même, dans les{" "}
                    {IMPORT_SEARCH_MAX_DAYS} jours au plus tard.
                </StateNote>
            )}
            <Card
                role="group"
                aria-label="Avancement de l'import"
                className="flex flex-col gap-4 px-4 py-5 sm:p-6"
            >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
                    <p className="font-quote text-muted-foreground text-lg">
                        <span className="text-foreground font-title mr-1.5 text-5xl font-medium leading-none">
                            {formatNumber(done)}
                        </span>
                        {doneLabel} {ofTotal}
                    </p>
                    <p className="text-subtle-foreground font-body text-xs">
                        {launchedLabel(createdAt)}
                    </p>
                </div>
                <ProgressGauge
                    ratio={total > 0 ? done / total : 0}
                    label="Livres traités"
                    valueNow={done}
                    valueMax={total}
                    valueText={`${formatNumber(done)} ${doneLabel} ${ofTotal}`}
                />
                <ImportFigures progress={progress} showPending />
            </Card>
            <StateNote tone="success" title="Vous pouvez quitter cette page">
                L'import continue sans vous, même appareil éteint.{" "}
                {justLaunched
                    ? "Il prend quelques secondes ou plus d'une demi-heure, selon votre fichier."
                    : "Vos livres apparaissent dans vos rayons au fur et à mesure."}
            </StateNote>
            <Button
                to="/library"
                size="touch"
                className="self-start max-sm:w-full"
            >
                Voir mes rayons
            </Button>
        </div>
    );
}
