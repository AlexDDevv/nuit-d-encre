import { IMPORT_REPORT_DAYS } from "@/lib/libraryImport";
import Card from "@/components/UI/Card";
import Banner from "@/components/UI/Banner/Banner";
import XpPill from "@/components/UI/Banner/XpPill";
import Button from "@/components/UI/Button";
import StateNote from "@/components/UI/StateNote";
import SectionHairline from "@/components/sections/shared/SectionHairline";
import { useXpReward } from "@/hooks/gamification/useXpReward";
import { useIsAbove } from "@/hooks/responsive/useMediaQuery";
import { cn } from "@/lib/utils";
import { ImportReportProps } from "@/types/types";
import ImportFigures from "./ImportFigures";
import MissingBooks from "./MissingBooks";

/** Import terminé : ce qui est rangé, et les introuvables à reprendre. */
export default function ImportReport({
    libraryImport: { progress, xpGranted },
    onNewImport,
}: ImportReportProps) {
    const xp = useXpReward("LIBRARY_IMPORTED");
    const isWide = useIsAbove("xl");
    const hasMissing = progress.notFound > 0;

    const figures = (
        <Card className="flex flex-col gap-2 px-4 py-5 sm:p-6">
            <SectionHairline as="h2" label="Votre import" />
            <ImportFigures progress={progress} />
        </Card>
    );
    const actions = (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button to="/library" size="touch">
                Voir mes rayons
            </Button>
            <Button variant="outlineMuted" size="touch" onClick={onNewImport}>
                Importer un autre fichier
            </Button>
        </div>
    );
    const newSheetsNote = progress.added > 0 && (
        <StateNote tone="info">
            Les fiches que nous venons de créer sont parfois incomplètes. Vous
            pouvez les compléter depuis la page de chaque livre.
        </StateNote>
    );
    const retention = (
        <p className="text-subtle-foreground font-body text-sm">
            Ce rapport reste ici pendant {IMPORT_REPORT_DAYS} jours.
        </p>
    );

    return (
        <div
            className={cn(
                "flex w-full flex-col gap-6",
                !hasMissing && "max-w-190",
            )}
        >
            {xpGranted && xp !== undefined && (
                <Banner
                    variant="completion"
                    title="Votre bibliothèque est chez elle"
                >
                    Premier import terminé : <XpPill amount={xp} />
                </Banner>
            )}
            {isWide && hasMissing ? (
                <>
                    {actions}
                    <div className="grid grid-cols-5 items-start gap-10">
                        <div className="col-span-3">
                            <MissingBooks count={progress.notFound} />
                        </div>
                        <div className="col-span-2 flex flex-col gap-5">
                            {figures}
                            {newSheetsNote}
                            {retention}
                        </div>
                    </div>
                </>
            ) : (
                <>
                    {figures}
                    {actions}
                    {newSheetsNote}
                    {hasMissing && <MissingBooks count={progress.notFound} />}
                    {retention}
                </>
            )}
        </div>
    );
}
