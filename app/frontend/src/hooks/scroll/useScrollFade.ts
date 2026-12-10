import { useEffect, useRef } from "react";

/**
 * Pose `data-fade-start` / `data-fade-end` sur une zone qui défile, pour
 * l'utilitaire `scroll-fade` (vertical) ou `scroll-fade-x` (horizontal) :
 * fondu seulement du côté où il reste du contenu caché, rien quand tout
 * tient. Écrit dans le DOM, sans rendu React.
 */
export function useScrollFade<T extends HTMLElement>(axis: "x" | "y" = "y") {
    const ref = useRef<T>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const update = () => {
            const [offset, size, visible] =
                axis === "x"
                    ? [el.scrollLeft, el.scrollWidth, el.clientWidth]
                    : [el.scrollTop, el.scrollHeight, el.clientHeight];
            el.toggleAttribute("data-fade-start", offset > 1);
            el.toggleAttribute("data-fade-end", size - visible - offset > 1);
        };
        // La zone et son contenu changent de taille (favoris chargés, barre
        // repliée, fenêtre redimensionnée) : on mesure à nouveau.
        const resize = new ResizeObserver(update);
        const observeChildren = () => {
            resize.disconnect();
            resize.observe(el);
            for (const child of Array.from(el.children)) resize.observe(child);
            update();
        };
        const children = new MutationObserver(observeChildren);
        children.observe(el, { childList: true });
        observeChildren();
        el.addEventListener("scroll", update, { passive: true });
        return () => {
            el.removeEventListener("scroll", update);
            resize.disconnect();
            children.disconnect();
        };
    }, [axis]);

    return ref;
}
