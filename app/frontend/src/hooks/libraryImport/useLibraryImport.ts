import { useEffect, useRef } from "react";
import { useQuery } from "@apollo/client";
import { GET_MY_LATEST_LIBRARY_IMPORT } from "@/graphql/libraryImport/libraryImport";
import { LibraryImport } from "@/types/types";
import { refreshLibrary } from "./refreshLibrary";

const POLL_MS = 5_000;
/** En pause, rien n'avance avant une minute au mieux. */
const PAUSED_POLL_MS = 30_000;

/**
 * Dernier import du lecteur, suivi tant qu'il cherche des livres et que l'onglet
 * est visible. Les rayons affichés se rechargent quand
 * des livres arrivent. Une panne garde les derniers chiffres reçus.
 */
export function useLibraryImport({ skip = false } = {}) {
    const {
        data: latest,
        previousData,
        error,
        refetch,
        startPolling,
        stopPolling,
        client,
    } = useQuery<{ myLatestLibraryImport: LibraryImport | null }>(
        GET_MY_LATEST_LIBRARY_IMPORT,
        {
            skip,
            fetchPolicy: "network-only",
            nextFetchPolicy: "cache-first",
            skipPollAttempt: () => document.hidden,
        },
    );
    const data = latest ?? previousData;
    const libraryImport = data?.myLatestLibraryImport ?? null;
    // `skip` garde `previousData` : sans lui ici, le suivi continuerait.
    const isRunning = !skip && !!libraryImport && !libraryImport.finishedAt;
    const pollMs = libraryImport?.isPaused ? PAUSED_POLL_MS : POLL_MS;

    useEffect(() => {
        if (!isRunning) return;
        startPolling(pollMs);
        return stopPolling;
    }, [isRunning, pollMs, startPolling, stopPolling]);

    const lastSeen = useRef<LibraryImport | null>(null);
    useEffect(() => {
        const before = lastSeen.current;
        lastSeen.current = libraryImport;
        if (!libraryImport || before?.id !== libraryImport.id) return;
        if (
            before.progress.added !== libraryImport.progress.added ||
            before.xpGranted !== libraryImport.xpGranted
        )
            refreshLibrary(client, libraryImport);
    }, [client, libraryImport]);

    return {
        libraryImport,
        isRunning,
        /** Rien reçu encore : ni import, ni « aucun import ». */
        isUnknown: !data,
        error,
        refetch,
    };
}
