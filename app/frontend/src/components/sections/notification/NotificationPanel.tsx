import { countOf } from "@/lib/format";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { LuArrowRight } from "react-icons/lu";
import { useModalLock } from "@/hooks/modal/useModalLock";
import { useNotifications } from "@/hooks/notification/useNotifications";
import { useScrollFade } from "@/hooks/scroll/useScrollFade";
import { NotificationPanelProps } from "@/types/types";
import NotificationList from "./NotificationList";

const PANEL_SIZE = 20;
const GAP = 8;

/**
 * Panneau des dernières notifications, ancré à droite de la cloche de la
 * sidebar. Chargé à chaque ouverture ; fermé par Échap, un clic à l'extérieur
 * ou un changement de page, le focus revenant à la cloche.
 */
export default function NotificationPanel({
    anchor,
    onClose,
}: NotificationPanelProps) {
    const panelRef = useRef<HTMLElement>(null);
    const listRef = useScrollFade<HTMLDivElement>();
    const { items, loading, error, refetch } = useNotifications(PANEL_SIZE);
    const fresh = items.filter((item) => item.isNew).length;

    // Fermé par une navigation : le focus va à la nouvelle page
    // (`FocusMainOnNavigate`), pas à la cloche.
    const restoreFocus = useRef(true);
    useModalLock(true, onClose, panelRef, restoreFocus);

    const [position, setPosition] = useState({ top: 0, left: 0 });
    useLayoutEffect(() => {
        const rect = anchor.getBoundingClientRect();
        setPosition({ top: rect.top, left: rect.right + GAP });
    }, [anchor]);

    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node;
            if (
                !panelRef.current?.contains(target) &&
                !anchor.contains(target)
            ) {
                onClose();
            }
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [anchor, onClose]);

    const { pathname } = useLocation();
    const openedOn = useRef(pathname);
    useEffect(() => {
        if (pathname === openedOn.current) return;
        restoreFocus.current = false;
        onClose();
    }, [pathname, onClose]);

    return createPortal(
        <section
            ref={panelRef}
            role="dialog"
            aria-labelledby="notifications-panel-title"
            tabIndex={-1}
            style={{ top: position.top, left: position.left }}
            className="bg-popover border-border shadow-panel w-100 z-80 fixed flex max-h-[min(40rem,calc(100dvh-2rem))] flex-col overflow-hidden rounded-xl border focus:outline-none"
        >
            <header className="border-border flex items-baseline justify-between gap-3 border-b px-4 py-3">
                <h2
                    id="notifications-panel-title"
                    className="text-foreground font-title text-base font-bold"
                >
                    Notifications
                </h2>
                {fresh > 0 && (
                    <span className="text-primary font-body text-xs">
                        {countOf(fresh, "nouvelle", "nouvelles")}
                    </span>
                )}
            </header>
            <div
                ref={listRef}
                className="scroll-fade min-h-0 flex-1 overflow-y-auto"
            >
                <NotificationList
                    variant="panel"
                    items={items}
                    loading={loading}
                    error={error}
                    onRetry={() => void refetch()}
                />
            </div>
            {items.length > 0 && (
                <Link
                    to="/notifications"
                    className="border-border text-primary font-body hover:bg-muted/40 focus-visible:ring-ring flex items-center justify-center gap-2 border-t px-4 py-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
                >
                    Tout voir
                    <LuArrowRight aria-hidden="true" />
                </Link>
            )}
        </section>,
        document.body,
    );
}
