import { useMemo, useState } from "react";
import { LuFile } from "react-icons/lu";
import Button from "@/components/UI/Button";
import { useIsAbove } from "@/hooks/responsive/useMediaQuery";
import { countOf } from "@/lib/format";
import { summarizeDraft } from "@/lib/libraryImport";
import { ImportPreviewProps } from "@/types/types";
import ImportBooks from "./ImportBooks";
import ImportSummary from "./ImportSummary";
import LaunchErrorBanner from "./LaunchErrorBanner";

/**
 * Deuxième étape : vérifier les livres lus et choisir de reprendre ses notes.
 * Rien n'est envoyé avant « Importer ». Le bouton reste à portée : dans le
 * panneau latéral sur grand écran, au-dessus de la barre d'onglets sinon.
 */
export default function ImportPreview({
    draft,
    isLaunching,
    launchError,
    isFirstImport,
    onLaunch,
    onChangeFile,
    onFollow,
}: ImportPreviewProps) {
    // Les notes deviennent publiques : jamais reprises sans un geste.
    const [includeRatings, setIncludeRatings] = useState(false);
    const isWide = useIsAbove("xl");
    const summary = useMemo(() => summarizeDraft(draft.books), [draft.books]);
    const launch = () => onLaunch(includeRatings);

    const launchButton = (
        <Button size="touch" fullWidth loading={isLaunching} onClick={launch}>
            {isLaunching
                ? "Import en cours de lancement…"
                : `Importer ${countOf(draft.books.length, "livre", "livres")}`}
        </Button>
    );
    const summaryPanel = (
        <ImportSummary
            draft={draft}
            summary={summary}
            includeRatings={includeRatings}
            onIncludeRatingsChange={setIncludeRatings}
            disabled={isLaunching}
            isFirstImport={isFirstImport}
            action={isWide ? launchButton : undefined}
        />
    );
    const books = (
        <ImportBooks
            books={draft.books}
            undatedRead={summary.undatedRead}
            showRatings={includeRatings}
            asTable={isWide}
        />
    );

    return (
        <>
            {launchError && (
                <LaunchErrorBanner
                    error={launchError}
                    onRetry={launch}
                    onFollow={onFollow}
                />
            )}
            <div className="border-border bg-card flex flex-wrap items-center gap-x-3 rounded-xl border-2 px-4 py-2">
                <LuFile
                    size={18}
                    aria-hidden="true"
                    className="text-gold-muted shrink-0"
                />
                <span className="text-foreground wrap-anywhere min-w-0 flex-1 basis-48 font-mono text-xs">
                    {draft.fileName}
                </span>
                <Button
                    variant="link"
                    size="link"
                    disabled={isLaunching}
                    onClick={onChangeFile}
                >
                    Changer de fichier
                </Button>
            </div>
            {isWide ? (
                <div className="flex items-start gap-8">
                    {books}
                    {summaryPanel}
                </div>
            ) : (
                <>
                    {summaryPanel}
                    {books}
                    <div className="bg-card/94 border-border bottom-tab-bar sticky z-20 -mx-4 border-t px-4 py-3 md:bottom-0 md:-mx-10 md:px-10">
                        {launchButton}
                    </div>
                </>
            )}
        </>
    );
}
