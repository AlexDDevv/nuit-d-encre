import { Outlet, ScrollRestoration } from "react-router-dom";
import { Toaster } from "sonner";
import Sidebar from "@/components/sections/sidebar/Sidebar";
import SiteBannerHost from "@/components/sections/banner/SiteBannerHost";
import EnvironmentBadge from "@/components/UI/EnvironmentBadge";

function App() {
    return (
        <>
            {/* Nouvelle page : retour en haut ; précédent / suivant : position
                restaurée. Les filtres et recherches (paramètres d'URL) passent
                preventScrollReset pour ne pas faire défiler la page. */}
            <ScrollRestoration />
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
                <main className="flex min-w-0 flex-1 flex-col gap-20 px-4 pb-10 pt-8 md:p-10">
                    <SiteBannerHost />
                    <Outlet />
                </main>
            </div>
        </>
    );
}

export default App;
