import { useEffect, useRef } from "react";

/**
 * Pose `data-fade-top` / `data-fade-bottom` sur une zone qui défile, pour
 * l'utilitaire `scroll-fade` : fondu seulement du côté où il reste du contenu
 * caché, rien quand tout tient. Écrit dans le DOM, sans rendu React.
 */
export function useScrollFade<T extends HTMLElement>() {
    const ref = useRef<T>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const update = () => {
            const hiddenBelow =
                el.scrollHeight - el.clientHeight - el.scrollTop > 1;
            el.toggleAttribute("data-fade-top", el.scrollTop > 1);
            el.toggleAttribute("data-fade-bottom", hiddenBelow);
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
    }, []);

    return ref;
}
