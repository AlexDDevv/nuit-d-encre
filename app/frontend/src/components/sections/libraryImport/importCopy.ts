import { countOf, formatNumber } from "@/lib/format";
import { importOutcome, LIBRARY_IMPORT_MAX_BOOKS } from "@/lib/libraryImport";
import {
    ImportCopy,
    ImportFileRefusal,
    ImportStep,
    LibraryImportProgress,
} from "@/types/types";

const CHOICE: ImportCopy = {
    title: "Importer depuis Goodreads",
    lead: "Vos livres rejoignent vos rayons avec leur statut et leur date de lecture. Rien de ce qui s'y trouve déjà ne change.",
};

/** Titre et mot d'accueil de chaque étape, sauf le rapport (`reportCopy`). */
const STEP_COPY: Record<Exclude<ImportStep, "report">, ImportCopy> = {
    choice: CHOICE,
    limit: CHOICE,
    preview: {
        title: "Vérifiez vos livres",
        lead: "Voici ce qui rejoindra vos rayons. Un livre qui s'y trouve déjà gardera son statut et sa note.",
    },
    tracking: {
        title: "Vos livres rejoignent vos rayons",
        lead: "Les livres déjà au catalogue sont rangés aussitôt. Nous cherchons les autres sur Open Library, puis sur Google Books.",
    },
};

function reportCopy(progress: LibraryImportProgress): ImportCopy {
    const { total, added, alreadyThere, notFound } = progress;
    const single = total === 1;
    const inFile = `${formatNumber(total)} livres de votre fichier`;
    const missing = countOf(
        notFound,
        "reste introuvable",
        "restent introuvables",
    );

    switch (importOutcome(progress)) {
        case "allFound":
            return {
                title: single
                    ? "Votre livre est rangé"
                    : "Tous vos livres sont rangés",
                lead: single
                    ? "Le livre de votre fichier a trouvé sa place."
                    : `Les ${inFile} ont trouvé leur place.`,
            };
        case "someMissing":
            return {
                title: "Vos livres sont rangés",
                lead: `${countOf(added, "livre a rejoint", "livres ont rejoint")} vos rayons, ${missing}.`,
            };
        case "nothingNew":
            return {
                title: "Rien de nouveau à ranger",
                lead: single
                    ? "Le livre de votre fichier était déjà dans vos rayons. Son statut et sa note n'ont pas changé."
                    : `Les ${inFile} étaient déjà dans vos rayons. Leur statut et leur note n'ont pas changé.`,
            };
        case "nothingNewSomeMissing":
            return {
                title: "Rien de nouveau à ranger",
                lead: `${countOf(alreadyThere, "livre était", "livres étaient")} déjà dans vos rayons, ${missing}.`,
            };
        case "nothingFound":
            return {
                title: "Aucun livre retrouvé",
                lead: single
                    ? "Nous avons cherché le livre de votre fichier sans le retrouver. Vos rayons n'ont pas changé."
                    : `Nous avons cherché les ${inFile} sans en retrouver un seul. Vos rayons n'ont pas changé.`,
            };
    }
}

export function stepCopy(
    step: ImportStep,
    progress?: LibraryImportProgress,
): ImportCopy {
    if (step !== "report") return STEP_COPY[step];
    return progress ? reportCopy(progress) : CHOICE;
}

/** Explication d'un fichier refusé. */
export function refusalCopy(refusal: ImportFileRefusal): ImportCopy {
    switch (refusal.reason) {
        case "foreign":
            return {
                title: "Ce fichier ne vient pas de Goodreads",
                lead: "Votre bibliothèque n'y apparaît pas. Reprenez le fichier téléchargé chez Goodreads, sans l'ouvrir ni le modifier, puis choisissez-le ici.",
            };
        case "empty":
            return {
                title: "Ce fichier ne contient aucun livre",
                lead: "Il vient bien de Goodreads, mais nous n'y avons trouvé aucun livre. Vérifiez que « Mes livres » en contient, puis exportez à nouveau votre bibliothèque.",
            };
        case "tooMany":
            return {
                title: `Un import accueille ${formatNumber(LIBRARY_IMPORT_MAX_BOOKS)} livres au plus`,
                lead: `Le vôtre en contient ${formatNumber(refusal.count)}. Ouvrez-le dans un tableur, répartissez les lignes dans deux fichiers en gardant la première ligne dans chacun, puis importez-les l'un après l'autre.`,
            };
    }
}
