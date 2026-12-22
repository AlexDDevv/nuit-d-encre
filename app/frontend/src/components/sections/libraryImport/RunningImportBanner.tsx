import Banner from "@/components/UI/Banner/Banner";
import { countOf } from "@/lib/format";
import { LIBRARY_IMPORT_PATH } from "@/lib/libraryImport";
import { RunningImportBannerProps } from "@/types/types";

/**
 * Import en cours, au-dessus des rayons. Muette pour les lecteurs d'écran :
 * son compteur change toutes les quelques secondes.
 */
export default function RunningImportBanner({
    progress: { added, pending },
}: RunningImportBannerProps) {
    const shelved =
        added > 0
            ? countOf(added, "livre rangé", "livres rangés")
            : "Aucun livre rangé pour le moment";
    return (
        <Banner
            quiet
            variant="info"
            icon="import"
            title={`${shelved}, ${countOf(pending, "encore cherché", "encore cherchés")}`}
            action={{
                label: "Suivre l'import",
                ariaLabel: "Suivre l'import",
                to: LIBRARY_IMPORT_PATH,
            }}
        >
            Votre bibliothèque Goodreads rejoint vos rayons.
        </Banner>
    );
}
