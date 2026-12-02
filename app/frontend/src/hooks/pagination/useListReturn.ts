import type { MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { readListReturn } from "@/lib/listNavigation";

/**
 * Lien de retour d'une fiche vers sa liste (« Catalogue », « Auteurs »). Venu
 * de la liste, il revient en arrière dans l'historique : page, filtres et
 * position de défilement sont restaurés. Sinon il ouvre la liste nue.
 */
export function useListReturn(listPath: string) {
    const location = useLocation();
    const navigate = useNavigate();
    const from = readListReturn(location.state, listPath);

    const onClick = (event: MouseEvent<HTMLElement>) => {
        if (!from) return;
        event.preventDefault();
        navigate(-1);
    };

    return { to: from ?? listPath, onClick };
}
