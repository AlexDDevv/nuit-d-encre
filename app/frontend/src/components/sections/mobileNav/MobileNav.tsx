import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "motion/react";
import { LuEllipsis, LuPlus, LuX } from "react-icons/lu";
import Scrim from "@/components/UI/Scrim";
import { useAuthContext } from "@/hooks/auth/useAuthContext";
import { useModalLock } from "@/hooks/modal/useModalLock";
import { INFO_LINKS, NAV, memberLinks } from "@/data/navigation";
import { isOnPath, isScribePath, scribeTarget } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import MobileHeader from "./MobileHeader";
import MobileMorePanel from "./MobileMorePanel";
import { NavItem } from "@/types/types";

/**
 * Navigation des écrans mobiles : en-tête en haut de page, barre de cinq
 * onglets fixée en bas (pouce à portée) et panneau « Plus » pour le reste.
 * Le quatrième onglet suit la session : Auteurs pour un visiteur, Fil pour un
 * membre (les auteurs passent alors dans le panneau).
 */
export default function MobileNav() {
    const { user } = useAuthContext();
    const { pathname, key: locationKey } = useLocation();
    const [open, setOpen] = useState(false);
    const [lastLocationKey, setLastLocationKey] = useState(locationKey);
    const panelRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();

    // La navigation vit dans le layout racine et n'est jamais démontée : le
    // panneau se referme à chaque navigation (y compris vers la page courante),
    // pendant le rendu pour que la sortie démarre dès la nouvelle page.
    if (locationKey !== lastLocationKey) {
        setLastLocationKey(locationKey);
        setOpen(false);
    }

    useModalLock(open, () => {
        setOpen(false);
        toggleRef.current?.focus();
    });
    useEffect(() => {
        if (open) panelRef.current?.focus();
    }, [open]);

    const scribe = scribeTarget(pathname);
    const onScribe = isScribePath(pathname);
    const tabs = [NAV.books, NAV.library, user ? NAV.feed : NAV.authors];
    const activeTab = onScribe
        ? undefined
        : tabs.find((tab) => isOnPath(pathname, tab.href));
    // Une page rangée dans le panneau (et absente des onglets) allume « Plus ».
    const onPanelPage =
        !onScribe &&
        !activeTab &&
        [NAV.authors, ...memberLinks(user), ...INFO_LINKS].some((link) =>
            isOnPath(pathname, link.href),
        );
    const moreActive = open || onPanelPage;

    const renderTab = (tab: NavItem) => (
        <li key={tab.href}>
            <TabLink tab={tab} active={!open && activeTab === tab} />
        </li>
    );

    return (
        <MotionConfig reducedMotion="user">
            <MobileHeader />

            <Scrim visible={open} onClose={() => setOpen(false)} />
            <AnimatePresence>
                {open && <MobileMorePanel ref={panelRef} id={panelId} />}
            </AnimatePresence>

            <nav
                aria-label="Navigation principale"
                className="bg-popover border-border inset-shadow-highlight h-tab-bar pb-safe-bottom fixed inset-x-0 bottom-0 z-50 border-t"
            >
                <ul className="grid h-full grid-cols-5 px-2">
                    {tabs.slice(0, 2).map(renderTab)}
                    <li>
                        <Link
                            to={scribe.href}
                            // Nom accessible = libellé visible complété (WCAG 2.5.3).
                            aria-label={`Ajouter ${scribe.noun}`}
                            aria-current={
                                !open && onScribe ? "page" : undefined
                            }
                            className={tabClasses(true)}
                        >
                            <TabIndicator visible={!open && onScribe} />
                            <span
                                className={cn(
                                    "bg-primary text-primary-foreground grid h-8 w-12 place-items-center rounded-lg text-xl transition-transform active:scale-95",
                                    !open && "shadow-glow-gold",
                                )}
                            >
                                <LuPlus aria-hidden="true" />
                            </span>
                            <span className="font-bold">Ajouter</span>
                        </Link>
                    </li>
                    {tabs.slice(2).map(renderTab)}
                    <li>
                        <button
                            ref={toggleRef}
                            type="button"
                            onClick={() => setOpen((prev) => !prev)}
                            aria-expanded={open}
                            aria-controls={open ? panelId : undefined}
                            className={tabClasses(moreActive)}
                        >
                            <TabIndicator visible={moreActive} />
                            <TabIcon icon={open ? LuX : LuEllipsis} />
                            <span className={cn(open && "font-bold")}>
                                {open ? "Fermer" : "Plus"}
                            </span>
                        </button>
                    </li>
                </ul>
            </nav>
        </MotionConfig>
    );
}

function tabClasses(active: boolean) {
    return cn(
        "relative flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg text-xs transition-colors -outline-offset-2",
        active
            ? "text-primary"
            : "text-muted-foreground hover:text-primary active:text-primary",
    );
}

function TabIndicator({ visible }: { visible: boolean }) {
    if (!visible) return null;
    return (
        <span
            aria-hidden="true"
            className="bg-primary shadow-glow-gold absolute left-1/2 top-0 h-0.5 w-7 -translate-x-1/2 rounded-b-sm"
        />
    );
}

function TabIcon({ icon: Icon }: { icon: NavItem["icon"] }) {
    return (
        <span className="grid h-8 w-14 place-items-center text-xl">
            <Icon aria-hidden="true" />
        </span>
    );
}

function TabLink({ tab, active }: { tab: NavItem; active: boolean }) {
    return (
        <Link
            to={tab.href}
            aria-current={active ? "page" : undefined}
            className={tabClasses(active)}
        >
            <TabIndicator visible={active} />
            <TabIcon icon={tab.icon} />
            <span className={cn(active && "font-bold")}>
                {tab.shortLabel ?? tab.label}
            </span>
        </Link>
    );
}
