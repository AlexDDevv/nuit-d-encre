import { LuBookOpen } from "react-icons/lu";
import Button from "@/components/UI/Button";
import EmptyStateCard from "@/components/UI/EmptyStateCard";
import { EmptyLibraryProps } from "@/types/types";
import ImportLink from "./ImportLink";

/** Rayons vides : le catalogue, ou l'import (déjà lancé avec `isImporting`). */
export default function EmptyLibrary({ isImporting }: EmptyLibraryProps) {
    return (
        <EmptyStateCard
            align="center"
            iconSize="md"
            titleAs="h2"
            icon={<LuBookOpen size={20} aria-hidden="true" />}
            title={
                isImporting
                    ? "Vos premiers livres sont en chemin"
                    : "Vos rayons attendent leur premier livre"
            }
            description={
                isImporting
                    ? "Les livres de votre import apparaîtront ici un à un. En attendant, rien ne vous empêche de fouiller le catalogue."
                    : "Cherchez un titre dans le catalogue, ou faites venir d'un coup la bibliothèque que vous teniez sur Goodreads."
            }
            actions={
                <>
                    <Button to="/books" size="touch">
                        Parcourir le catalogue
                    </Button>
                    {!isImporting && <ImportLink asButton />}
                </>
            }
        />
    );
}
