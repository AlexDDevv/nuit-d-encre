import { useMutation } from "@apollo/client";
import {
    GET_MY_LATEST_LIBRARY_IMPORT,
    IMPORT_LIBRARY,
} from "@/graphql/libraryImport/libraryImport";
import { ImportLibraryInput, LibraryImport } from "@/types/types";
import { refreshLibrary } from "./refreshLibrary";

/** Lance un import, qui devient aussitôt « le dernier import » du lecteur. */
export function useLaunchImport() {
    const [mutate, { loading, error, reset, client }] = useMutation<
        { importLibrary: LibraryImport },
        { data: ImportLibraryInput }
    >(IMPORT_LIBRARY, {
        update(cache, { data }) {
            if (!data) return;
            cache.writeQuery({
                query: GET_MY_LATEST_LIBRARY_IMPORT,
                data: { myLatestLibraryImport: data.importLibrary },
            });
        },
    });

    /** Renvoie l'import, ou null si le serveur l'a refusé (voir `error`). */
    const launch = async (
        input: ImportLibraryInput,
    ): Promise<LibraryImport | null> => {
        const result = await mutate({
            variables: { data: input },
            // L'échec s'affiche dans la page, par `error`.
            onError: () => undefined,
        });
        const created = result.data?.importLibrary ?? null;
        if (created) refreshLibrary(client, created);
        return created;
    };

    return { launch, isLaunching: loading, launchError: error, reset };
}
