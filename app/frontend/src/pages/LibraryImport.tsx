import { useEffect, useRef, useState } from "react";
import LoadErrorBanner from "@/components/UI/Banner/LoadErrorBanner";
import PageTitle from "@/components/UI/PageTitle";
import LibraryImportSkeleton from "@/components/UI/skeleton/LibraryImportSkeleton";
import PageHeader from "@/components/sections/shared/PageHeader";
import ImportFileStep from "@/components/sections/libraryImport/ImportFileStep";
import ImportLimitStep from "@/components/sections/libraryImport/ImportLimitStep";
import ImportPreview from "@/components/sections/libraryImport/ImportPreview";
import ImportReport from "@/components/sections/libraryImport/ImportReport";
import ImportTracking from "@/components/sections/libraryImport/ImportTracking";
import { stepCopy } from "@/components/sections/libraryImport/importCopy";
import { useGoodreadsFile } from "@/hooks/libraryImport/useGoodreadsFile";
import { useLaunchImport } from "@/hooks/libraryImport/useLaunchImport";
import { useLibraryImport } from "@/hooks/libraryImport/useLibraryImport";
import { GRAPHQL_ERROR_CODES, hasGraphQLErrorCode } from "@/lib/graphqlErrors";
import { ImportStep } from "@/types/types";

/** Ce qu'un lecteur d'écran entend d'un import suivi, jamais ses compteurs. */
function trackingStatus(step: ImportStep, isPaused?: boolean): string {
    if (step === "report") return "Import terminé";
    if (step !== "tracking") return "";
    return isPaused ? "La recherche fait une pause" : "Import en cours";
}

/**
 * Import d'une bibliothèque Goodreads : choisir le fichier, vérifier, suivre,
 * lire le rapport. L'étape se déduit de l'import en base ; seuls le fichier
 * choisi et l'envie d'en importer un autre vivent dans la page.
 */
export default function LibraryImport() {
    const { libraryImport, isUnknown, error, refetch } = useLibraryImport();
    const { launch, isLaunching, launchError, reset } = useLaunchImport();
    const file = useGoodreadsFile();
    const [wantsAnother, setWantsAnother] = useState(false);
    const [launchedId, setLaunchedId] = useState<string | null>(null);

    let step: ImportStep;
    if (file.draft) {
        step = hasGraphQLErrorCode(
            launchError,
            GRAPHQL_ERROR_CODES.tooManyRequests,
        )
            ? "limit"
            : "preview";
    } else if (!libraryImport || wantsAnother) step = "choice";
    else step = libraryImport.finishedAt ? "report" : "tracking";

    // Une étape remplace l'autre sans changer d'adresse : le focus et l'écran
    // reviennent au titre, comme après une navigation.
    const titleRef = useRef<HTMLHeadingElement>(null);
    const shownStep = useRef<ImportStep | null>(null);
    useEffect(() => {
        if (isUnknown) return;
        if (shownStep.current && shownStep.current !== step) {
            titleRef.current?.focus({ preventScroll: true });
            window.scrollTo({ top: 0 });
        }
        shownStep.current = step;
    }, [isUnknown, step]);

    const leavePreview = () => {
        reset();
        file.clear();
    };

    const handleLaunch = async (includeRatings: boolean) => {
        if (!file.draft) return;
        const { books } = file.draft;
        const created = await launch({ books, includeRatings });
        if (!created) return;
        setLaunchedId(created.id);
        setWantsAnother(false);
        file.clear();
    };

    if (isUnknown && !error) return <LibraryImportSkeleton />;

    const { title, lead } = stepCopy(step, libraryImport?.progress);

    return (
        <section className="max-w-330 mx-auto flex w-full flex-col gap-8">
            <PageTitle>{title}</PageTitle>
            <PageHeader
                kicker="Vos rayons"
                kickerTo="/library"
                title={title}
                lead={lead}
                titleRef={titleRef}
            />
            <p role="status" className="sr-only">
                {trackingStatus(step, libraryImport?.isPaused)}
            </p>
            {isUnknown ? (
                <LoadErrorBanner
                    onRetry={() => void refetch()}
                    retryAriaLabel="Recharger votre import"
                >
                    Impossible de savoir où en est votre import. S'il est lancé,
                    il continue sans vous.
                </LoadErrorBanner>
            ) : (
                <>
                    {step === "choice" && (
                        <ImportFileStep
                            refusal={file.refusal}
                            isReading={file.isReading}
                            onFile={(chosen) => void file.read(chosen)}
                        />
                    )}
                    {step === "limit" && <ImportLimitStep />}
                    {step === "preview" && file.draft && (
                        <ImportPreview
                            draft={file.draft}
                            isLaunching={isLaunching}
                            launchError={launchError}
                            isFirstImport={!libraryImport}
                            onLaunch={(ratings) => void handleLaunch(ratings)}
                            onChangeFile={leavePreview}
                            onFollow={() => {
                                leavePreview();
                                setWantsAnother(false);
                                void refetch();
                            }}
                        />
                    )}
                    {step === "tracking" && libraryImport && (
                        <ImportTracking
                            libraryImport={libraryImport}
                            justLaunched={launchedId === libraryImport.id}
                            hasError={!!error}
                            onRetry={() => void refetch()}
                        />
                    )}
                    {step === "report" && libraryImport && (
                        <ImportReport
                            libraryImport={libraryImport}
                            onNewImport={() => setWantsAnother(true)}
                        />
                    )}
                </>
            )}
        </section>
    );
}
