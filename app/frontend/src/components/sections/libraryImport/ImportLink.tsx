import { ImportLinkProps } from "@/types/types";
import { LuImport } from "react-icons/lu";
import Button from "@/components/UI/Button";
import { LIBRARY_IMPORT_PATH } from "@/lib/libraryImport";

/** Entrée de l'import depuis la bibliothèque : lien discret, ou bouton. */
export default function ImportLink({ asButton = false }: ImportLinkProps) {
    return (
        <Button
            to={LIBRARY_IMPORT_PATH}
            variant={asButton ? "outline" : "link"}
            size={asButton ? "touch" : "link"}
            leftIcon={<LuImport size={16} aria-hidden="true" />}
        >
            Importer depuis Goodreads
        </Button>
    );
}
