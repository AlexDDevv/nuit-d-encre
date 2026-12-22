import { gql } from "@apollo/client";

const LIBRARY_IMPORT_FIELDS = gql`
    fragment LibraryImportFields on LibraryImport {
        id
        createdAt
        finishedAt
        xpGranted
        isPaused
        progress {
            total
            pending
            added
            alreadyThere
            notFound
        }
    }
`;

export const GET_MY_LATEST_LIBRARY_IMPORT = gql`
    query MyLatestLibraryImport {
        myLatestLibraryImport {
            ...LibraryImportFields
        }
    }
    ${LIBRARY_IMPORT_FIELDS}
`;

/** Livres introuvables, demandés par le seul rapport (jusqu'à 2 000). */
export const GET_MISSING_BOOKS = gql`
    query LibraryImportMissingBooks {
        myLatestLibraryImport {
            id
            missingBooks {
                id
                title
                author
            }
        }
    }
`;

export const GET_IMPORT_REWARD_DUE = gql`
    query LibraryImportRewardDue {
        isLibraryImportRewardDue
    }
`;

export const IMPORT_LIBRARY = gql`
    mutation ImportLibrary($data: ImportLibraryInput!) {
        importLibrary(data: $data) {
            ...LibraryImportFields
        }
    }
    ${LIBRARY_IMPORT_FIELDS}
`;
