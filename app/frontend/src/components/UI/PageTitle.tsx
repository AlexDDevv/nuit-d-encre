import { Helmet } from "react-helmet-async";

/**
 * Titre de l'onglet, « <page> | Nuit d'Encre » : c'est aussi ce qu'un lecteur
 * d'écran annonce à l'arrivée sur la page (WCAG 2.4.2). Une page par titre.
 */
export default function PageTitle({ children }: { children: string }) {
    return (
        <Helmet>
            <title>{`${children} | Nuit d'Encre`}</title>
        </Helmet>
    );
}
