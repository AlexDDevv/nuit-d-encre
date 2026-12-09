import { RefObject, useEffect, useRef } from "react";

const FOCUSABLE = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled]):not([type='hidden'])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
].join(",");

/** Modales ouvertes, de la plus ancienne à la plus récente : seule la dernière réagit au clavier. */
const openModals: symbol[] = [];

const focusablesIn = (container: HTMLElement) =>
    [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.getClientRects().length > 0,
    );

/**
 * Tant que `active` est vrai : défilement de la page bloqué, Échap appelle
 * `onEscape`. Avec `containerRef` (le panneau `role="dialog"`, qui porte
 * `tabIndex={-1}`), le focus entre dans la modale à l'ouverture (sauf si un
 * champ l'a déjà pris par `autoFocus`), Tab et Maj+Tab y restent, et il
 * revient à l'élément qui l'avait ouverte à la fermeture.
 *
 * Modales empilées (citation ouverte depuis une séance) : seule la plus
 * récente reçoit Échap et Tab.
 */
export function useModalLock(
    active: boolean,
    onEscape: () => void,
    containerRef?: RefObject<HTMLElement | null>,
    /**
     * À faux au moment de fermer, le focus n'est pas rendu au déclencheur :
     * fermeture par une navigation, où il va au contenu de la nouvelle page.
     */
    restoreFocusRef?: RefObject<boolean>,
) {
    const onEscapeRef = useRef(onEscape);
    useEffect(() => {
        onEscapeRef.current = onEscape;
    });

    useEffect(() => {
        if (!active) return;
        const id = Symbol("modal");
        openModals.push(id);
        const isTop = () => openModals[openModals.length - 1] === id;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const opener =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
        const container = containerRef?.current;
        // Lu à la fermeture, volontairement : c'est la raison de fermer qui compte.
        const restoreFocus = restoreFocusRef;
        if (container && !container.contains(document.activeElement)) {
            container.focus({ preventScroll: true });
        }

        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isTop() || e.defaultPrevented) return;
            if (e.key === "Escape") {
                onEscapeRef.current();
                return;
            }
            const box = containerRef?.current;
            if (e.key !== "Tab" || !box) return;
            const items = focusablesIn(box);
            if (items.length === 0) {
                e.preventDefault();
                box.focus();
                return;
            }
            const first = items[0];
            const last = items[items.length - 1];
            const current = document.activeElement;
            const outside = !box.contains(current);
            if (
                e.shiftKey &&
                (outside || current === first || current === box)
            ) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && (outside || current === last)) {
                e.preventDefault();
                first.focus();
            }
        };
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            openModals.splice(openModals.indexOf(id), 1);
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
            if (restoreFocus?.current !== false && opener?.isConnected) {
                opener.focus({ preventScroll: true });
            }
        };
    }, [active, containerRef, restoreFocusRef]);
}
