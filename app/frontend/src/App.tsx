import { useRef } from "react";
import { Outlet, ScrollRestoration } from "react-router-dom";
import { Toaster } from "sonner";
import Sidebar from "@/components/sections/sidebar/Sidebar";
import SiteBannerHost from "@/components/sections/banner/SiteBannerHost";
import EnvironmentBadge from "@/components/UI/EnvironmentBadge";
import { FocusMainOnNavigate } from "@/components/sections/navigation/FocusMainOnNavigate";

function App() {
    const mainRef = useRef<HTMLElement>(null);

    return (
        <>
            {/* Premier arrêt de Tab : saute la navigation. */}
            <a
                href="#contenu"
                className="bg-primary text-primary-foreground font-body shadow-modal z-100 sr-only rounded-md px-4 py-2.5 text-sm font-bold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
            >
                Aller au contenu
            </a>
            {/* Nouvelle page : retour en haut ; précédent / suivant : position
                restaurée. Les filtres et recherches (paramètres d'URL) passent
                preventScrollReset pour ne pas faire défiler la page. */}
            <ScrollRestoration />
            <FocusMainOnNavigate mainRef={mainRef} />
            <EnvironmentBadge />
            <Toaster
                richColors
                theme="dark"
                position="bottom-right"
                closeButton
                // Au-dessus de la barre d'onglets mobile.
                mobileOffset={{
                    bottom: "calc(var(--spacing-tab-bar) + 1rem)",
                }}
            />
            <div className="max-md:pb-tab-bar flex min-h-dvh max-md:flex-col">
                <Sidebar />
                <main
                    id="contenu"
                    ref={mainRef}
                    tabIndex={-1}
                    className="flex min-w-0 flex-1 flex-col gap-20 px-4 pb-10 pt-8 outline-none md:p-10"
                >
                    <SiteBannerHost />
                    <Outlet />
                </main>
            </div>
        </>
    );
}

export default App;
