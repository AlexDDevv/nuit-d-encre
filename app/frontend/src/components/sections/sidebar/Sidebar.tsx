import { useState, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { useLocalStorage } from "@/hooks/storage/useLocalStorage";
import { useIsAbove } from "@/hooks/responsive/useMediaQuery";
import { cn } from "@/lib/utils";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import SidebarHeader from "./SidebarHeader";
import SidebarFavorites from "./SidebarFavorites";
import SidebarActionButton from "./SidebarActionButton";
import SidebarNav from "./SidebarNav";
import SidebarFooter from "./SidebarFooter";
import Scrim from "@/components/UI/Scrim";
import MobileNav from "@/components/sections/mobileNav/MobileNav";

export default function Sidebar() {
    const { user } = useAuthContext();
    const [collapsed, setCollapsed] = useLocalStorage(
        "sidebar-collapsed",
        false,
    );
    const [overlayOpen, setOverlayOpen] = useState(false);
    const { key: locationKey } = useLocation();
    const [lastLocationKey, setLastLocationKey] = useState(locationKey);
    // Uniquement des bornes `>=` (md/lg de Tailwind) : un couple max-width 767px
    // / min-width 768px laisse un trou aux largeurs fractionnaires (zoom, mise à
    // l'échelle Windows) où le rendu desktop déplié s'affichait une frame.
    const isMdUp = useIsAbove("md");
    const isLgUp = useIsAbove("lg");
    const isMobile = !isMdUp;
    const isTablet = isMdUp && !isLgUp;

    // La sidebar vit dans le layout racine : React Router ne la démonte jamais,
    // l'overlay survivrait donc à la navigation. On le referme pendant le rendu
    // plutôt que dans un effet, pour que l'animation de sortie démarre dès la
    // première frame de la nouvelle page. `key` change à chaque navigation — y
    // compris vers la route courante et lors des retours navigateur — là où
    // `pathname` resterait identique.
    if (locationKey !== lastLocationKey) {
        setLastLocationKey(locationKey);
        setOverlayOpen(false);
    }

    const isSmallScreen = isMobile || isTablet;
    const isEffectivelyCollapsed = isTablet ? !overlayOpen : collapsed;

    const handleToggle = useCallback(() => {
        if (isSmallScreen) {
            setOverlayOpen((prev) => !prev);
        } else {
            setCollapsed((prev) => !prev);
        }
    }, [isSmallScreen, setCollapsed]);

    const handleOverlayClose = useCallback(() => {
        setOverlayOpen(false);
    }, []);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === "Escape" && overlayOpen) {
                setOverlayOpen(false);
            }
        },
        [overlayOpen],
    );

    // Mobile : barre d'onglets en bas et panneau « Plus » (MobileNav).
    if (isMobile) return <MobileNav />;

    const sidebarContent = (
        <>
            <SidebarHeader
                collapsed={isEffectivelyCollapsed}
                onToggle={handleToggle}
            />
            <SidebarFavorites collapsed={isEffectivelyCollapsed} />
            <SidebarActionButton collapsed={isEffectivelyCollapsed} />
            <SidebarNav collapsed={isEffectivelyCollapsed} />
            <SidebarFooter
                collapsed={isEffectivelyCollapsed}
                isAuthenticated={!!user}
            />
        </>
    );

    // Tablet: collapsed sidebar + overlay when open
    if (isTablet) {
        return (
            <>
                <Scrim visible={overlayOpen} onClose={handleOverlayClose} />
                {/* Échap referme le panneau déplié, depuis n'importe quel lien qu'il contient. */}
                {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
                <aside
                    aria-label="Navigation principale"
                    onKeyDown={handleKeyDown}
                    className={cn(
                        "bg-card border-border flex shrink-0 flex-col overflow-hidden border-r transition-[width] duration-300 ease-in-out",
                        overlayOpen
                            ? "fixed inset-y-0 left-0 z-50 w-64 shadow-lg"
                            : "w-18 sticky top-0 h-screen",
                    )}
                >
                    {sidebarContent}
                </aside>
            </>
        );
    }

    // Desktop: fixed sidebar
    return (
        <aside
            aria-label="Navigation principale"
            className={cn(
                "bg-card border-border sticky top-0 flex h-screen shrink-0 flex-col overflow-hidden border-r transition-[width] duration-300 ease-in-out",
                collapsed ? "w-18" : "w-64",
            )}
        >
            {sidebarContent}
        </aside>
    );
}
